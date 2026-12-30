package expo.modules.cutout

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.util.UUID
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

private const val N = 320
private const val MAX = 900
private val MEAN = floatArrayOf(0.485f, 0.456f, 0.406f)
private val STD = floatArrayOf(0.229f, 0.224f, 0.225f)

/** Lifts a garment from its photo, on the device. Same model and steps as src/lib/cutout.web.ts: keep both in step. */
class CutoutModule : Module() {
  private val env by lazy { OrtEnvironment.getEnvironment() }
  private val session: OrtSession by lazy {
    env.createSession(appContext.reactContext!!.assets.open("u2netp.onnx").use { it.readBytes() })
  }
  // Direct and owned here: onnxruntime reads it in place. Given any other buffer it reads a copy that
  // nothing holds once R8 has shrunk the app, and a garbage collection during run() crashes.
  private val input: FloatBuffer by lazy {
    ByteBuffer.allocateDirect(3 * N * N * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()
  }

  override fun definition() = ModuleDefinition {
    Name("Cutout")
    AsyncFunction("cut") { uri: String -> cut(uri) }
  }

  // one photo at a time: they share the input buffer
  @Synchronized
  private fun cut(uri: String): Map<String, Any> {
    val source = BitmapFactory.decodeFile(Uri.parse(uri).path) ?: error("Unreadable photo")
    val k = min(1f, MAX.toFloat() / max(source.width, source.height))
    val w = (source.width * k).roundToInt()
    val h = (source.height * k).roundToInt()
    val photo = Bitmap.createScaledBitmap(source, w, h, true)

    val small = IntArray(N * N)
    Bitmap.createScaledBitmap(photo, N, N, true).getPixels(small, 0, N, 0, 0, N, N)
    fun channel(p: Int, c: Int) = (p shr (16 - 8 * c)) and 255
    val top = max(1, small.maxOf { p -> maxOf(channel(p, 0), channel(p, 1), channel(p, 2)) }).toFloat()
    input.clear()
    for (c in 0..2) for (p in small) input.put((channel(p, c) / top - MEAN[c]) / STD[c])
    input.rewind()

    val mask = FloatArray(N * N)
    OnnxTensor.createTensor(env, input, longArrayOf(1, 3, N.toLong(), N.toLong())).use { tensor ->
      session.run(mapOf(session.inputNames.first() to tensor)).use { (it[0] as OnnxTensor).floatBuffer.get(mask) }
    }
    val lo = mask.min()
    val hi = mask.max()

    val px = IntArray(w * h)
    photo.getPixels(px, 0, w, 0, 0, w, h)
    val bins = HashMap<Int, LongArray>()
    var x0 = w; var y0 = h; var x1 = 0; var y1 = 0; var solid = 0
    for (y in 0 until h) for (x in 0 until w) {
      // bilinear read of the 320×320 mask, then a firmer edge
      val u = min(N - 1.001f, x.toFloat() / w * N)
      val v = min(N - 1.001f, y.toFloat() / h * N)
      val m = v.toInt() * N + u.toInt()
      val fu = u - u.toInt(); val fv = v - v.toInt()
      val raw = (mask[m] * (1 - fu) + mask[m + 1] * fu) * (1 - fv) + (mask[m + N] * (1 - fu) + mask[m + N + 1] * fu) * fv
      val e = (((raw - lo) / (hi - lo) - 0.3f) / 0.45f).coerceIn(0f, 1f)
      val a = e * e * (3 - 2 * e)
      val p = px[y * w + x]
      px[y * w + x] = ((a * 255).toInt() shl 24) or (p and 0xFFFFFF)
      if (a > 0.5f) { solid++; x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y) }
      if (a > 0.95f) {
        val r = channel(p, 0); val g = channel(p, 1); val b = channel(p, 2)
        val n = bins.getOrPut(((r shr 5) shl 6) or ((g shr 5) shl 3) or (b shr 5)) { LongArray(4) }
        n[0]++; n[1] += r.toLong(); n[2] += g.toLong(); n[3] += b.toLong()
      }
    }
    if (solid < w * h * 0.02 || bins.isEmpty()) error("Nothing stands out")

    val cw = x1 - x0 + 1; val ch = y1 - y0 + 1
    fun solidAt(x: Double, y: Double) = (px[(y0 + (y * (ch - 1)).toInt()) * w + x0 + (x * (cw - 1)).toInt()] ushr 24) > 127
    fun spread(y: Double): Double {
      val xs = (0..100).map { it / 100.0 }.filter { solidAt(it, y) }
      return if (xs.isEmpty()) 0.0 else xs.last() - xs.first()
    }
    val gap = (0..9).sumOf { y -> (0..9).count { x -> !solidAt(0.4 + x * 0.02, 0.8 + y * 0.018) } } / 100.0
    val taper = spread(0.85) / max(0.01, (3..9).maxOf { spread(it * 0.05) })
    val out = Bitmap.createBitmap(px, y0 * w + x0, w, cw, ch, Bitmap.Config.ARGB_8888)
    val file = File(appContext.cacheDirectory, "cutout-${UUID.randomUUID()}.png")
    file.outputStream().use { out.compress(Bitmap.CompressFormat.PNG, 100, it) }
    val best = bins.values.maxBy { it[0] }
    val hex = "#%02x%02x%02x".format(best[1] / best[0], best[2] / best[0], best[3] / best[0])
    return mapOf("uri" to Uri.fromFile(file).toString(), "width" to cw, "height" to ch, "hex" to hex, "gap" to gap, "taper" to taper)
  }
}
