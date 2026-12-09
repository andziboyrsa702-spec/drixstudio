#include <Processing.NDI.Lib.h>
#include <cstdint>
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
constexpr std::uint32_t kMaxWidth = 3840;
constexpr std::uint32_t kMaxHeight = 2160;

bool readExact(char* destination, std::size_t length) {
  std::cin.read(destination, static_cast<std::streamsize>(length));
  return static_cast<std::size_t>(std::cin.gcount()) == length;
}

struct FrameHeader {
  std::uint32_t magic;
  std::uint32_t width;
  std::uint32_t height;
  std::uint32_t stride;
  std::uint32_t dataSize;
};
}

int main(int argc, char** argv) {
#ifdef _WIN32
  _setmode(_fileno(stdin), _O_BINARY);
#endif
  const std::string sourceName = argc > 1 ? argv[1] : "DRIX STUDIO Program";
  if (!NDIlib_initialize()) {
    std::cerr << "NDI runtime initialization failed.";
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
    std::cerr << "Could not create NDI sender.";
    return 3;
  }

  std::cout << "READY" << std::endl;
  while (true) {
    FrameHeader header{};
    if (!readExact(reinterpret_cast<char*>(&header), sizeof(header))) break;
    if (header.magic != kMagic || header.width == 0 || header.height == 0 ||
        header.width > kMaxWidth || header.height > kMaxHeight ||
        header.stride != header.width * 4 ||
        header.dataSize != header.stride * header.height) {
      std::cerr << "Rejected malformed or oversized frame.";
      break;
    }

    std::vector<std::uint8_t> pixels(header.dataSize);
    if (!readExact(reinterpret_cast<char*>(pixels.data()), pixels.size())) break;
    for (std::size_t i = 0; i < pixels.size(); i += 4) {
      std::swap(pixels[i], pixels[i + 2]);
    }

    NDIlib_video_frame_v2_t frame{};
    frame.xres = static_cast<int>(header.width);
    frame.yres = static_cast<int>(header.height);
    frame.FourCC = NDIlib_FourCC_type_BGRA;
    frame.frame_rate_N = 15;
    frame.frame_rate_D = 1;
    frame.picture_aspect_ratio = static_cast<float>(header.width) / static_cast<float>(header.height);
    frame.frame_format_type = NDIlib_frame_format_type_progressive;
    frame.timecode = NDIlib_send_timecode_synthesize;
    frame.p_data = pixels.data();
    frame.line_stride_in_bytes = static_cast<int>(header.stride);
    frame.p_metadata = nullptr;
    NDIlib_send_send_video_v2(sender, &frame);
  }

  NDIlib_send_destroy(sender);
  NDIlib_destroy();
  return 0;
}
