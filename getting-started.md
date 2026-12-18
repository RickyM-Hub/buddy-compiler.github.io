---
layout: default
title: Getting started
---

# Getting started

## Clone buddy-mlir

Start with the [LLVM dependencies](https://llvm.org/docs/GettingStarted.html#requirements).
The following commands use the Linux and pip setup from the
[buddy-mlir build instructions]({{ site.repository_url }}/buddy-mlir#getting-started).
Run the remaining commands from the `buddy-mlir` directory.

```sh
sudo apt install flatbuffers-compiler libflatbuffers-dev libnuma-dev
git clone git@github.com:buddy-compiler/buddy-mlir.git
cd buddy-mlir
git submodule update --init llvm
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Build and test LLVM, MLIR and Clang

```sh
cmake -G Ninja -S llvm/llvm -B llvm/build \
    -DLLVM_ENABLE_PROJECTS="mlir;clang" \
    -DLLVM_ENABLE_RUNTIMES="openmp" \
    -DLLVM_TARGETS_TO_BUILD="host;RISCV" \
    -DLLVM_ENABLE_ASSERTIONS=ON \
    -DOPENMP_ENABLE_LIBOMPTARGET=OFF \
    -DCMAKE_BUILD_TYPE=RELEASE \
    -DMLIR_ENABLE_BINDINGS_PYTHON=ON \
    -DPython3_EXECUTABLE="$(which python)" \
    -DPython_EXECUTABLE="$(which python)"
ninja -C llvm/build check-clang check-mlir check-openmp
```

## Build buddy-mlir

```sh
cmake -G Ninja -S . -B build \
    -DMLIR_DIR=$PWD/llvm/build/lib/cmake/mlir \
    -DLLVM_DIR=$PWD/llvm/build/lib/cmake/llvm \
    -DLLVM_ENABLE_ASSERTIONS=ON \
    -DCMAKE_BUILD_TYPE=RELEASE \
    -DBUDDY_MLIR_ENABLE_PYTHON_PACKAGES=ON \
    -DPython3_EXECUTABLE="$(which python)" \
    -DPython_EXECUTABLE="$(which python)"
ninja -C build
ninja -C build check-buddy
```

## MLIR matrix multiplication {#matmul}

`linalg.matmul` multiplies the two inputs and accumulates the result into `%c`.
The [full example]({{ site.repository_url }}/buddy-mlir/blob/main/examples/MLIRLinalg/linalg-matmul.mlir)
includes input initialization, the entry point and the test commands.

```mlir
{% include matmul.mlir %}```
