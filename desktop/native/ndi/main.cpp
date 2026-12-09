#include <Processing.NDI.Lib.h>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

namespace {
constexpr std::uint32_t kMagic = 0x44524958;
constexpr std::uint32_t kVideoPacket = 1;
constexpr std::uint32_t kAudioPacket = 2;
constexpr std::uint32_t kMaxWidth = 3840;
constexpr std::uint32_t kMaxHeight = 2160;

bool readExact(char* destination, std::size_t length) {
  std::cin.read(destination, static_cast<std::streamsize>(length));
  return static_cast<std::size_t>(std::cin.gcount()) == length;
}

struct PacketHeader {
  std::uint32_t magic;
  std::uint32_t type;
  std::uint32_t field1;
  std::uint32_t field2;
  std::uint32_t field3;
  std::uint32_t dataSize;
};

bool sendVideo(NDIlib_send_instance_t sender, const PacketHeader& packet) {
  const auto width = packet.field1;
  const auto height = packet.field2;
  const auto stride = packet.field3;
  if (width == 0 || height == 0 || width > kMaxWidth || height > kMaxHeight ||
      stride != width * 4ULL ||
      packet.dataSize != static_cast<std::uint64_t>(stride) * height) {
    std::cerr << "Rejected malformed or oversized video frame." << std::endl;
    return false;
  }

  std::vector<std::uint8_t> pixels(packet.dataSize);
  if (!readExact(reinterpret_cast<char*>(pixels.data()), pixels.size())) return false;
  for (std::size_t i = 0; i < pixels.size(); i += 4) {
    std::swap(pixels[i], pixels[i + 2]);
  }

  NDIlib_video_frame_v2_t frame{};
  frame.xres = static_cast<int>(width);
  frame.yres = static_cast<int>(height);
  frame.FourCC = NDIlib_FourCC_type_BGRA;
  frame.frame_rate_N = 15;
  frame.frame_rate_D = 1;
  frame.picture_aspect_ratio = static_cast<float>(width) / static_cast<float>(height);
  frame.frame_format_type = NDIlib_frame_format_type_progressive;
  frame.timecode = NDIlib_send_timecode_synthesize;
  frame.p_data = pixels.data();
  frame.line_stride_in_bytes = static_cast<int>(stride);
  frame.p_metadata = nullptr;
  NDIlib_send_send_video_v2(sender, &frame);
  return true;
}

bool sendAudio(NDIlib_send_instance_t sender, const PacketHeader& packet) {
  const auto sampleRate = packet.field1;
  const auto channels = packet.field2;
  const auto samples = packet.field3;
  const std::uint64_t expectedBytes =
      static_cast<std::uint64_t>(samples) * channels * sizeof(float);
  if (sampleRate < 8000 || sampleRate > 192000 ||
      channels < 1 || channels > 2 || samples == 0 || samples > 8192 ||
      expectedBytes != packet.dataSize) {
    std::cerr << "Rejected malformed NDI audio packet." << std::endl;
    return false;
  }

  std::vector<float> interleaved(static_cast<std::size_t>(samples) * channels);
  if (!readExact(reinterpret_cast<char*>(interleaved.data()), packet.dataSize)) return false;

  // NDI FLTP expects one contiguous plane per channel, not interleaved PCM.
  std::vector<float> planar(interleaved.size());
  for (std::uint32_t sample = 0; sample < samples; ++sample) {
    for (std::uint32_t channel = 0; channel < channels; ++channel) {
      planar[channel * samples + sample] = interleaved[sample * channels + channel];
    }
  }

  NDIlib_audio_frame_v3_t frame{};
  frame.sample_rate = static_cast<int>(sampleRate);
  frame.no_channels = static_cast<int>(channels);
  frame.no_samples = static_cast<int>(samples);
  frame.timecode = NDIlib_send_timecode_synthesize;
  frame.FourCC = NDIlib_FourCC_type_FLTP;
  frame.p_data = reinterpret_cast<std::uint8_t*>(planar.data());
  frame.channel_stride_in_bytes = static_cast<int>(samples * sizeof(float));
  frame.p_metadata = nullptr;
  NDIlib_send_send_audio_v3(sender, &frame);
  return true;
}
}

int main(int argc, char** argv) {
#ifdef _WIN32
  _setmode(_fileno(stdin), _O_BINARY);
#endif
  const std::string sourceName = argc > 1 ? argv[1] : "DRIX STUDIO Program";
  if (!NDIlib_initialize()) {
    std::cerr << "NDI runtime initialization failed." << std::endl;
    return 2;
  }

  NDIlib_send_create_t create{};
  create.p_ndi_name = sourceName.c_str();
  create.p_groups = nullptr;
  create.clock_video = true;
  create.clock_audio = false;

  NDIlib_send_instance_t sender = NDIlib_send_create(&create);
  if (!sender) {
    NDIlib_destroy();
    std::cerr << "Could not create NDI sender." << std::endl;
    return 3;
  }

  std::cout << "READY" << std::endl;
  while (true) {
    std::uint32_t prefix[2]{};
    if (!readExact(reinterpret_cast<char*>(prefix), sizeof(prefix))) break;
    if (prefix[0] != kMagic) {
      std::cerr << "Rejected packet with invalid magic." << std::endl;
      break;
    }

    PacketHeader packet{};
    packet.magic = prefix[0];
    packet.type = prefix[1];
    if (!readExact(reinterpret_cast<char*>(&packet.field1), sizeof(PacketHeader) - sizeof(prefix))) break;

    bool accepted = false;
    if (packet.type == kVideoPacket) {
      accepted = sendVideo(sender, packet);
    } else if (packet.type == kAudioPacket) {
      accepted = sendAudio(sender, packet);
    } else {
      std::cerr << "Rejected packet with unknown media type." << std::endl;
      break;
    }
    if (!accepted) break;
  }

  NDIlib_send_destroy(sender);
  NDIlib_destroy();
  return 0;
}
