cmake_minimum_required(VERSION 3.20)
project(DrixNdiSender LANGUAGES CXX)

if(NOT DEFINED NDI_SDK_DIR)
  message(FATAL_ERROR "Set NDI_SDK_DIR to the installed NDI SDK directory.")
endif()

find_path(NDI_INCLUDE_DIR Processing.NDI.Lib.h
  PATHS "${NDI_SDK_DIR}/Include" "${NDI_SDK_DIR}/include"
  NO_DEFAULT_PATH)
find_library(NDI_LIBRARY
  NAMES Processing.NDI.Lib.x64 Processing.NDI.Lib
  PATHS "${NDI_SDK_DIR}/Lib/x64" "${NDI_SDK_DIR}/lib/x64"
  NO_DEFAULT_PATH)

if(NOT NDI_INCLUDE_DIR OR NOT NDI_LIBRARY)
  message(FATAL_ERROR "Could not find the NDI SDK header and x64 library under NDI_SDK_DIR.")
endif()

add_executable(DRIX-NDI-Sender main.cpp)
target_compile_features(DRIX-NDI-Sender PRIVATE cxx_std_17)
target_include_directories(DRIX-NDI-Sender PRIVATE "${NDI_INCLUDE_DIR}")
target_link_libraries(DRIX-NDI-Sender PRIVATE "${NDI_LIBRARY}")
set_target_properties(DRIX-NDI-Sender PROPERTIES
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/../bin"
  RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_CURRENT_SOURCE_DIR}/../bin")
