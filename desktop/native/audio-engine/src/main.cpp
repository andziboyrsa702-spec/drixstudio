#include <RtAudio.h>
#include <nlohmann/json.hpp>

#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <exception>
#include <iostream>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <thread>
#include <vector>

using json = nlohmann::json;
namespace {
constexpr unsigned int kMaxChannels = 64;
constexpr float kMaxRouteGain = 4.0F;

std::string apiName(RtAudio::Api api) {
  return RtAudio::getApiName(api);
}

std::optional<RtAudio::Api> parseApi(const std::string& name) {
  if (name.empty() || name == "default") return RtAudio::UNSPECIFIED;
  const auto api = RtAudio::getCompiledApiByName(name);
  if (api == RtAudio::UNSPECIFIED) return std::nullopt;
  return api;
}

class AudioEngine {
 public:
  AudioEngine() {
    for (auto& route : routes_) route.store(0.0F, std::memory_order_relaxed);
    for (auto& gain : inputGains_) gain.store(1.0F, std::memory_order_relaxed);
    for (auto& muted : inputMutes_) muted.store(false, std::memory_order_relaxed);
    for (auto& gain : outputGains_) gain.store(1.0F, std::memory_order_relaxed);
    for (auto& muted : outputMutes_) muted.store(false, std::memory_order_relaxed);
  }

  ~AudioEngine() { closeStream(); }

  json listDevices(const std::string& requestedApi) {
    std::vector<RtAudio::Api> compiled;
    RtAudio::getCompiledApi(compiled);
    json apis = json::array();
    json devices = json::array();

    for (const auto api : compiled) {
      const auto name = apiName(api);
      if (!requestedApi.empty() && requestedApi != "all" && requestedApi != name) continue;
      apis.push_back({{"id", name}, {"name", RtAudio::getApiDisplayName(api)}});
      RtAudio audio(api, [](RtAudioErrorType, const std::string& message) {
        std::cerr << "RtAudio: " << message << std::endl;
      });
      for (const auto id : audio.getDeviceIds()) {
        const auto info = audio.getDeviceInfo(id);
        if (info.name.empty()) continue;
        devices.push_back({
          {"api", name},
          {"id", id},
          {"name", info.name},
          {"inputChannels", info.inputChannels},
          {"outputChannels", info.outputChannels},
          {"duplexChannels", info.duplexChannels},
          {"defaultInput", info.isDefaultInput},
          {"defaultOutput", info.isDefaultOutput},
          {"sampleRates", info.sampleRates},
          {"preferredSampleRate", info.preferredSampleRate}
        });
      }
    }
    return {{"ok", true}, {"apis", apis}, {"devices", devices}};
  }

  json openStream(const json& args) {
    std::lock_guard<std::mutex> lock(controlMutex_);
    closeStreamUnlocked();

    const auto apiText = args.value("api", std::string("wasapi"));
    const auto parsedApi = parseApi(apiText);
    if (!parsedApi.has_value()) return error("Requested audio API is not compiled into this engine.");
    const auto api = *parsedApi;
    if (api == RtAudio::UNSPECIFIED) return error("Choose an explicit audio API before opening a stream.");

    const auto inputChannels = args.value("inputChannels", 0U);
    const auto outputChannels = args.value("outputChannels", 2U);
    const auto sampleRate = args.value("sampleRate", 48000U);
    auto bufferFrames = args.value("bufferFrames", 128U);
    const auto inputFirst = args.value("inputFirstChannel", 0U);
    const auto outputFirst = args.value("outputFirstChannel", 0U);

    if (inputChannels == 0 && outputChannels == 0) return error("At least one input or output channel is required.");
    if (inputChannels > kMaxChannels || outputChannels > kMaxChannels) return error("Channel counts may not exceed 64.");
    if (sampleRate < 8000 || sampleRate > 192000) return error("Sample rate must be between 8000 and 192000 Hz.");
    if (bufferFrames != 0 && (bufferFrames < 16 || bufferFrames > 4096)) return error("Buffer size must be zero or between 16 and 4096 frames.");

    try {
      audio_ = std::make_unique<RtAudio>(api, [](RtAudioErrorType, const std::string& message) {
        std::cerr << "RtAudio: " << message << std::endl;
      });
    } catch (const std::exception& ex) {
      return error(std::string("Could not initialize audio API: ") + ex.what());
    }

    RtAudio::StreamParameters inputParams{};
    RtAudio::StreamParameters outputParams{};
    RtAudio::StreamParameters* inputPtr = nullptr;
    RtAudio::StreamParameters* outputPtr = nullptr;

    if (inputChannels > 0) {
      if (!args.contains("inputDeviceId")) return error("inputDeviceId is required for an input stream.");
      inputParams.deviceId = args.at("inputDeviceId").get<unsigned int>();
      inputParams.nChannels = inputChannels;
      inputParams.firstChannel = inputFirst;
      const auto info = audio_->getDeviceInfo(inputParams.deviceId);
      if (info.name.empty() || inputFirst > info.inputChannels || inputChannels > info.inputChannels - inputFirst) return error("Selected physical input channel range is not available on this device.");
      inputPtr = &inputParams;
    }
    if (outputChannels > 0) {
      if (!args.contains("outputDeviceId")) return error("outputDeviceId is required for an output stream.");
      outputParams.deviceId = args.at("outputDeviceId").get<unsigned int>();
      outputParams.nChannels = outputChannels;
      outputParams.firstChannel = outputFirst;
      const auto info = audio_->getDeviceInfo(outputParams.deviceId);
      if (info.name.empty() || outputFirst > info.outputChannels || outputChannels > info.outputChannels - outputFirst) return error("Selected physical output channel range is not available on this device.");
      outputPtr = &outputParams;
    }

    inputChannelCount_.store(inputChannels, std::memory_order_relaxed);
    outputChannelCount_.store(outputChannels, std::memory_order_relaxed);
    for (unsigned int channel = 0; channel < outputChannels; ++channel) {
      outputGains_[channel].store(1.0F, std::memory_order_relaxed);
      outputMutes_[channel].store(false, std::memory_order_relaxed);
    }
    for (auto& route : routes_) route.store(0.0F, std::memory_order_relaxed);
    for (unsigned int channel = 0; channel < std::min(inputChannels, outputChannels); ++channel) {
      routes_[channel * kMaxChannels + channel].store(1.0F, std::memory_order_relaxed);
    }
    resetMetrics();

    RtAudio::StreamOptions options{};
    options.flags = RTAUDIO_MINIMIZE_LATENCY | RTAUDIO_SCHEDULE_REALTIME;
    const auto openResult = audio_->openStream(
      outputPtr, inputPtr, RTAUDIO_FLOAT32, sampleRate, &bufferFrames,
      &AudioEngine::audioCallback, this, &options
    );
    if (openResult != RTAUDIO_NO_ERROR) {
      const auto message = audio_->getErrorText();
      audio_.reset();
      return error(message.empty() ? "Audio driver refused the requested stream configuration." : message);
    }
    const auto startResult = audio_->startStream();
    if (startResult != RTAUDIO_NO_ERROR) {
      const auto message = audio_->getErrorText();
      closeStreamUnlocked();
      return error(message.empty() ? "Audio driver could not start the stream." : message);
    }

    negotiatedBufferFrames_.store(bufferFrames, std::memory_order_relaxed);
    sampleRate_.store(audio_->getStreamSampleRate(), std::memory_order_relaxed);
    streamLatencyFrames_.store(audio_->getStreamLatency(), std::memory_order_relaxed);
    streamOpen_.store(true, std::memory_order_release);

    return {
      {"ok", true},
      {"api", apiName(audio_->getCurrentApi())},
      {"sampleRate", audio_->getStreamSampleRate()},
      {"bufferFrames", bufferFrames},
      {"inputChannels", inputChannels},
      {"outputChannels", outputChannels},
      {"latencyFrames", audio_->getStreamLatency()}
    };
  }

  json closeStream() {
    std::lock_guard<std::mutex> lock(controlMutex_);
    closeStreamUnlocked();
    return {{"ok", true}};
  }

  json setRouting(const json& args) {
    const auto input = args.value("inputChannel", kMaxChannels);
    const auto output = args.value("outputChannel", kMaxChannels);
    const auto gain = args.value("gain", 0.0F);
    if (input >= inputChannelCount_.load(std::memory_order_acquire) ||
        output >= outputChannelCount_.load(std::memory_order_acquire)) {
      return error("Routing channel index is outside the currently open physical stream.");
    }
    if (!std::isfinite(gain) || gain < -kMaxRouteGain || gain > kMaxRouteGain) {
      return error("Route gain must be finite and between -4.0 and +4.0.");
    }
    routes_[input * kMaxChannels + output].store(gain, std::memory_order_release);
    return {{"ok", true}, {"inputChannel", input}, {"outputChannel", output}, {"gain", gain}};
  }

  json setChannelControl(const json& args) {
    const auto input = args.value("inputChannel", kMaxChannels);
    const auto gainDb = args.value("gainDb", 0.0F);
    const auto muted = args.value("muted", false);
    if (input >= inputChannelCount_.load(std::memory_order_acquire)) return error("Native graph input channel is outside the active stream.");
    if (!std::isfinite(gainDb) || gainDb < -60.0F || gainDb > 12.0F) return error("Native graph input gain must be between -60 and +12 dB.");
    inputGains_[input].store(std::pow(10.0F, gainDb / 20.0F), std::memory_order_release);
    inputMutes_[input].store(muted, std::memory_order_release);
    return {{ "ok", true }, { "node", "physical-input" }, { "inputChannel", input }, { "gainDb", gainDb }, { "muted", muted }};
  }

  json setMonitorMix(const json& args) {
    const auto gainDb = args.value("gainDb", 0.0F);
    const auto pan = args.value("pan", 0.0F);
    const auto muted = args.value("muted", false);
    if (!std::isfinite(gainDb) || gainDb < -24.0F || gainDb > 6.0F) return error("Monitor gain must be between -24 and +6 dB.");
    if (!std::isfinite(pan) || pan < -1.0F || pan > 1.0F) return error("Monitor pan must be between -1 and +1.");
    monitorGain_.store(std::pow(10.0F, gainDb / 20.0F), std::memory_order_release);
    monitorPan_.store(pan, std::memory_order_release);
    monitorMuted_.store(muted, std::memory_order_release);
    return {{ "ok", true }, { "node", "monitor-output" }, { "gainDb", gainDb }, { "pan", pan }, { "muted", muted }};
  }

  json setOutputControl(const json& args) {
    const auto output = args.value("outputChannel", kMaxChannels);
    const auto gainDb = args.value("gainDb", 0.0F);
    const auto muted = args.value("muted", false);
    if (output >= outputChannelCount_.load(std::memory_order_acquire)) return error("Native cue output channel is outside the active hardware stream.");
    if (!std::isfinite(gainDb) || gainDb < -60.0F || gainDb > 12.0F) return error("Cue output gain must be between -60 and +12 dB.");
    outputGains_[output].store(std::pow(10.0F, gainDb / 20.0F), std::memory_order_release);
    outputMutes_[output].store(muted, std::memory_order_release);
    return {{"ok", true}, {"node", "cue-output"}, {"outputChannel", output}, {"gainDb", gainDb}, {"muted", muted}};
  }

  json metrics() const {
    const auto rate = sampleRate_.load(std::memory_order_relaxed);
    const auto latencyFrames = streamLatencyFrames_.load(std::memory_order_relaxed);
    return {
      {"ok", true},
      {"running", streamOpen_.load(std::memory_order_acquire)},
      {"nativeGraph", {{"inputControlNodes", inputChannelCount_.load(std::memory_order_relaxed)}, {"monitorOutputNode", true}, {"cueOutputControls", outputChannelCount_.load(std::memory_order_relaxed)}}},
      {"sampleRate", rate},
      {"bufferFrames", negotiatedBufferFrames_.load(std::memory_order_relaxed)},
      {"inputChannels", inputChannelCount_.load(std::memory_order_relaxed)},
      {"outputChannels", outputChannelCount_.load(std::memory_order_relaxed)},
      {"reportedStreamLatencyFrames", latencyFrames},
      {"reportedStreamLatencyMs", rate > 0 ? (1000.0 * static_cast<double>(latencyFrames) / rate) : 0.0},
      {"callbacks", callbackCount_.load(std::memory_order_relaxed)},
      {"inputOverflows", inputOverflows_.load(std::memory_order_relaxed)},
      {"outputUnderflows", outputUnderflows_.load(std::memory_order_relaxed)},
      {"callbackOverruns", callbackOverruns_.load(std::memory_order_relaxed)},
      {"maxCallbackDurationUs", maxCallbackDurationUs_.load(std::memory_order_relaxed)},
      {"maxStreamClockJitterUs", maxStreamClockJitterUs_.load(std::memory_order_relaxed)},
      {"streamClockDiscontinuities", streamClockDiscontinuities_.load(std::memory_order_relaxed)},
      {"streamClockDriftPpmEstimate", expectedStreamTimeNs_.load(std::memory_order_relaxed) > 0 ? (1.0e6 * static_cast<double>(streamClockErrorNs_.load(std::memory_order_relaxed)) / static_cast<double>(expectedStreamTimeNs_.load(std::memory_order_relaxed))) : 0.0}
    };
  }

 private:
  static json error(const std::string& message) { return {{"ok", false}, {"error", message}}; }

  static int audioCallback(void* outputBuffer, void* inputBuffer, unsigned int frames,
                           double streamTime, RtAudioStreamStatus status, void* userData) noexcept {
    auto* self = static_cast<AudioEngine*>(userData);
    const auto started = std::chrono::steady_clock::now();
    const auto rateForClock = self->sampleRate_.load(std::memory_order_relaxed);
    if (std::isfinite(streamTime) && rateForClock > 0) {
      if (self->previousStreamTime_ >= 0.0) {
        const auto deltaSeconds = streamTime - self->previousStreamTime_;
        const auto expectedSeconds = static_cast<double>(frames) / static_cast<double>(rateForClock);
        if (deltaSeconds > 0.0 && deltaSeconds < 10.0) {
          const auto errorNs = static_cast<std::int64_t>((deltaSeconds - expectedSeconds) * 1.0e9);
          const auto jitterUs = static_cast<std::uint64_t>(std::llabs(errorNs) / 1000);
          self->streamClockErrorNs_.fetch_add(errorNs, std::memory_order_relaxed);
          self->expectedStreamTimeNs_.fetch_add(static_cast<std::uint64_t>(expectedSeconds * 1.0e9), std::memory_order_relaxed);
          auto previousJitter = self->maxStreamClockJitterUs_.load(std::memory_order_relaxed);
          while (jitterUs > previousJitter && !self->maxStreamClockJitterUs_.compare_exchange_weak(previousJitter, jitterUs, std::memory_order_relaxed)) {}
          if (static_cast<double>(jitterUs) > std::max(1000.0, 500000.0 * expectedSeconds)) {
            self->streamClockDiscontinuities_.fetch_add(1, std::memory_order_relaxed);
          }
        } else {
          self->streamClockDiscontinuities_.fetch_add(1, std::memory_order_relaxed);
        }
      }
      self->previousStreamTime_ = streamTime;
    }
    if ((status & RTAUDIO_INPUT_OVERFLOW) != 0) self->inputOverflows_.fetch_add(1, std::memory_order_relaxed);
    if ((status & RTAUDIO_OUTPUT_UNDERFLOW) != 0) self->outputUnderflows_.fetch_add(1, std::memory_order_relaxed);

    const auto inputs = self->inputChannelCount_.load(std::memory_order_relaxed);
    const auto outputs = self->outputChannelCount_.load(std::memory_order_relaxed);
    auto* out = static_cast<float*>(outputBuffer);
    const auto* in = static_cast<const float*>(inputBuffer);

    if (out != nullptr) {
      std::fill(out, out + static_cast<std::size_t>(frames) * outputs, 0.0F);
      if (in != nullptr) {
        for (unsigned int frame = 0; frame < frames; ++frame) {
          for (unsigned int output = 0; output < outputs; ++output) {
            float mixed = 0.0F;
            for (unsigned int input = 0; input < inputs; ++input) {
              const auto channelGain = self->inputGains_[input].load(std::memory_order_relaxed);
              const auto channelMuted = self->inputMutes_[input].load(std::memory_order_relaxed);
              const auto routeGain = self->routes_[input * kMaxChannels + output].load(std::memory_order_relaxed);
              if (!channelMuted) mixed += in[static_cast<std::size_t>(frame) * inputs + input] * routeGain * channelGain;
            }
            const bool isMainMonitorPair = output < 2;
            const auto monitorGain = isMainMonitorPair ? (self->monitorMuted_.load(std::memory_order_relaxed) ? 0.0F : self->monitorGain_.load(std::memory_order_relaxed)) : 1.0F;
            const auto monitorPan = isMainMonitorPair ? self->monitorPan_.load(std::memory_order_relaxed) : 0.0F;
            const auto outputGain = self->outputGains_[output].load(std::memory_order_relaxed);
            const auto outputMuted = self->outputMutes_[output].load(std::memory_order_relaxed);
            float panGain = 1.0F;
            if (outputs >= 2 && output == 0) panGain = std::cos((monitorPan + 1.0F) * 0.78539816339F);
            else if (outputs >= 2 && output == 1) panGain = std::sin((monitorPan + 1.0F) * 0.78539816339F);
            out[static_cast<std::size_t>(frame) * outputs + output] = outputMuted ? 0.0F : std::clamp(mixed * monitorGain * panGain * outputGain, -1.0F, 1.0F);
          }
        }
      }
    }

    self->callbackCount_.fetch_add(1, std::memory_order_relaxed);
    const auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(
      std::chrono::steady_clock::now() - started).count();
    const auto duration = static_cast<std::uint64_t>(std::max<std::int64_t>(0, elapsed));
    auto previous = self->maxCallbackDurationUs_.load(std::memory_order_relaxed);
    while (duration > previous && !self->maxCallbackDurationUs_.compare_exchange_weak(
      previous, duration, std::memory_order_relaxed)) {}
    const auto rate = self->sampleRate_.load(std::memory_order_relaxed);
    if (rate > 0 && static_cast<double>(duration) > (1000000.0 * frames / rate)) {
      self->callbackOverruns_.fetch_add(1, std::memory_order_relaxed);
    }
    return 0;
  }

  void resetMetrics() {
    callbackCount_.store(0, std::memory_order_relaxed);
    inputOverflows_.store(0, std::memory_order_relaxed);
    outputUnderflows_.store(0, std::memory_order_relaxed);
    callbackOverruns_.store(0, std::memory_order_relaxed);
    maxCallbackDurationUs_.store(0, std::memory_order_relaxed);
    maxStreamClockJitterUs_.store(0, std::memory_order_relaxed);
    streamClockDiscontinuities_.store(0, std::memory_order_relaxed);
    streamClockErrorNs_.store(0, std::memory_order_relaxed);
    expectedStreamTimeNs_.store(0, std::memory_order_relaxed);
    previousStreamTime_ = -1.0;
  }

  void closeStreamUnlocked() {
    streamOpen_.store(false, std::memory_order_release);
    if (!audio_) return;
    if (audio_->isStreamRunning()) audio_->stopStream();
    if (audio_->isStreamOpen()) audio_->closeStream();
    audio_.reset();
    inputChannelCount_.store(0, std::memory_order_relaxed);
    outputChannelCount_.store(0, std::memory_order_relaxed);
    sampleRate_.store(0, std::memory_order_relaxed);
    streamLatencyFrames_.store(0, std::memory_order_relaxed);
    negotiatedBufferFrames_.store(0, std::memory_order_relaxed);
  }

  std::unique_ptr<RtAudio> audio_;
  std::mutex controlMutex_;
  std::array<std::atomic<float>, kMaxChannels * kMaxChannels> routes_{};
  std::array<std::atomic<float>, kMaxChannels> inputGains_{};
  std::array<std::atomic<bool>, kMaxChannels> inputMutes_{};
  std::array<std::atomic<float>, kMaxChannels> outputGains_{};
  std::array<std::atomic<bool>, kMaxChannels> outputMutes_{};
  std::atomic<float> monitorGain_{1.0F};
  std::atomic<float> monitorPan_{0.0F};
  std::atomic<bool> monitorMuted_{false};
  std::atomic<unsigned int> inputChannelCount_{0};
  std::atomic<unsigned int> outputChannelCount_{0};
  std::atomic<unsigned int> sampleRate_{0};
  std::atomic<unsigned int> negotiatedBufferFrames_{0};
  std::atomic<long> streamLatencyFrames_{0};
  std::atomic<bool> streamOpen_{false};
  std::atomic<std::uint64_t> callbackCount_{0};
  std::atomic<std::uint64_t> inputOverflows_{0};
  std::atomic<std::uint64_t> outputUnderflows_{0};
  std::atomic<std::uint64_t> callbackOverruns_{0};
  std::atomic<std::uint64_t> maxCallbackDurationUs_{0};
  std::atomic<std::uint64_t> maxStreamClockJitterUs_{0};
  std::atomic<std::uint64_t> streamClockDiscontinuities_{0};
  std::atomic<std::int64_t> streamClockErrorNs_{0};
  std::atomic<std::uint64_t> expectedStreamTimeNs_{0};
  double previousStreamTime_{-1.0};
};
}  // namespace

int main(int argc, char** argv) {
  if (argc < 2 || std::string(argv[1]) != "--stdio") {
    std::cerr << "Usage: DRIX-Audio-Engine --stdio" << std::endl;
    return 2;
  }

  AudioEngine engine;
  std::cout << json{{"type", "ready"}, {"message", "DRIX native audio engine initialized."}}.dump() << std::endl;

  std::string line;
  while (std::getline(std::cin, line)) {
    if (line.empty()) continue;
    try {
      const auto request = json::parse(line);
      const auto id = request.value("id", 0);
      const auto command = request.value("command", std::string{});
      const auto args = request.value("args", json::object());
      json result;

      if (command == "list-devices") {
        result = engine.listDevices(args.value("api", std::string("all")));
      } else if (command == "open-stream") {
        result = engine.openStream(args);
      } else if (command == "close-stream") {
        result = engine.closeStream();
      } else if (command == "set-routing") {
        result = engine.setRouting(args);
      } else if (command == "set-channel-control") {
        result = engine.setChannelControl(args);
      } else if (command == "set-monitor-mix") {
        result = engine.setMonitorMix(args);
      } else if (command == "set-output-control") {
        result = engine.setOutputControl(args);
      } else if (command == "get-metrics") {
        result = engine.metrics();
      } else if (command == "shutdown") {
        result = {{"ok", true}};
        std::cout << json{{"id", id}, {"ok", true}}.dump() << std::endl;
        break;
      } else {
        result = {{"ok", false}, {"error", "Unsupported native audio engine command."}};
      }

      result["id"] = id;
      std::cout << result.dump() << std::endl;
    } catch (const std::exception& ex) {
      std::cout << json{{"id", 0}, {"ok", false}, {"error", ex.what()}}.dump() << std::endl;
    }
  }

  engine.closeStream();
  return 0;
}
