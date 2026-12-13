cmake_minimum_required(VERSION 3.24)
project(DRIXAudioEngine VERSION 0.1.0 LANGUAGES CXX)

if(NOT WIN32)
  message(FATAL_ERROR "The first DRIX native audio engine target is Windows-only.")
endif()

option(DRIX_ENABLE_ASIO "Compile RtAudio's Windows ASIO backend. Confirm Steinberg licensing before distributing an ASIO-enabled proprietary build." OFF)
option(DRIX_ENABLE_WASAPI "Compile the Windows WASAPI fallback backend." ON)

include(FetchContent)
set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
set(RTAUDIO_BUILD_TESTING OFF CACHE BOOL "" FORCE)
set(RTAUDIO_BUILD_PYTHON OFF CACHE BOOL "" FORCE)
set(RTAUDIO_API_ASIO ${DRIX_ENABLE_ASIO} CACHE BOOL "" FORCE)
set(RTAUDIO_API_WASAPI ${DRIX_ENABLE_WASAPI} CACHE BOOL "" FORCE)
set(RTAUDIO_API_DS OFF CACHE BOOL "" FORCE)

FetchContent_Declare(
  rtaudio
  GIT_REPOSITORY https://github.com/thestk/rtaudio.git
  GIT_TAG 6.0.1
  GIT_SHALLOW TRUE
)
FetchContent_MakeAvailable(rtaudio)

FetchContent_Declare(
  nlohmann_json
  GIT_REPOSITORY https://github.com/nlohmann/json.git
  GIT_TAG v3.12.0
  GIT_SHALLOW TRUE
)
FetchContent_MakeAvailable(nlohmann_json)

add_executable(DRIX-Audio-Engine src/main.cpp)
target_compile_features(DRIX-Audio-Engine PRIVATE cxx_std_17)
target_link_libraries(DRIX-Audio-Engine PRIVATE rtaudio nlohmann_json::nlohmann_json)
if(MSVC)
  target_compile_options(DRIX-Audio-Engine PRIVATE /W4 /permissive- /EHsc)
  target_compile_definitions(DRIX-Audio-Engine PRIVATE NOMINMAX WIN32_LEAN_AND_MEAN)
endif()
set_target_properties(DRIX-Audio-Engine PROPERTIES
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${CMAKE_CURRENT_SOURCE_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_CURRENT_SOURCE_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_RELWITHDEBINFO "${CMAKE_CURRENT_SOURCE_DIR}/bin"
  RUNTIME_OUTPUT_DIRECTORY_MINSIZEREL "${CMAKE_CURRENT_SOURCE_DIR}/bin"
)
