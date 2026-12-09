cmake_minimum_required(VERSION 3.20)
project(DrixNdiSender LANGUAGES CXX)

if(NOT DEFINED NDI_SDK_DIR)
  message(FATAL_ERROR "Set NDI_SDK_DIR to the installed official NDI SDK directory.")
endif()

find_path(NDI_INCLUDE_DIR Processing.NDI.Lib.h
  PATHS "${NDI_SDK_DIR}/Include" "${NDI_SDK_DIR}/include"
        "${NDI_SDK_DIR}/lib/macOS/include" "${NDI_SDK_DIR}/lib/linux-x86_64/include"
  NO_DEFAULT_PATH)

if(WIN32)
  find_library(NDI_LIBRARY
    NAMES Processing.NDI.Lib.x64 Processing.NDI.Lib
    PATHS "${NDI_SDK_DIR}/Lib/x64" "${NDI_SDK_DIR}/lib/x64"
    NO_DEFAULT_PATH)
elseif(APPLE)
  find_library(NDI_LIBRARY
    NAMES ndi libndi
    PATHS "${NDI_SDK_DIR}/lib/macOS" "${NDI_SDK_DIR}/lib"
    NO_DEFAULT_PATH)
elseif(UNIX)
  find_library(NDI_LIBRARY
    NAMES ndi libndi
    PATHS "${NDI_SDK_DIR}/lib/linux-x86_64" "${NDI_SDK_DIR}/lib/x86_64-linux-gnu" "${NDI_SDK_DIR}/lib"
    NO_DEFAULT_PATH)
endif()

if(NOT NDI_INCLUDE_DIR OR NOT NDI_LIBRARY)
  message(FATAL_ERROR "Could not find the NDI SDK header and platform library under NDI_SDK_DIR.")
endif()

add_executable(DRIX-NDI-Sender main.cpp)
target_compile_features(DRIX-NDI-Sender PRIVATE cxx_std_17)
target_include_directories(DRIX-NDI-Sender PRIVATE "${NDI_INCLUDE_DIR}")
target_link_libraries(DRIX-NDI-Sender PRIVATE "${NDI_LIBRARY}")

set(NDI_BIN_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../bin")
set_target_properties(DRIX-NDI-Sender PROPERTIES
  RUNTIME_OUTPUT_DIRECTORY "${NDI_BIN_DIR}"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${NDI_BIN_DIR}"
  RUNTIME_OUTPUT_DIRECTORY_DEBUG "${NDI_BIN_DIR}"
  RUNTIME_OUTPUT_DIRECTORY_RELWITHDEBINFO "${NDI_BIN_DIR}"
  RUNTIME_OUTPUT_DIRECTORY_MINSIZEREL "${NDI_BIN_DIR}")

if(APPLE)
  set_target_properties(DRIX-NDI-Sender PROPERTIES INSTALL_RPATH "@executable_path")
elseif(UNIX)
  set_target_properties(DRIX-NDI-Sender PROPERTIES INSTALL_RPATH "$ORIGIN")
endif()
