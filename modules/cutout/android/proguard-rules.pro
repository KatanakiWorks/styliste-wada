# onnxruntime looks its Java classes up from native code, and holds buffers in fields nothing reads:
# R8 sees both as unused and removes them, which crashes the app at the first photo
-keep class ai.onnxruntime.** { *; }
