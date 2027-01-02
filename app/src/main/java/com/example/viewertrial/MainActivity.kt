package com.example.viewertrial

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.DocumentsContract
import android.provider.Settings
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 내 서재 뷰어 시험 앱.
 * - 고정 주소 https://appassets.androidplatform.net/assets/index.html (바꾸면 책·기록이 안 보임)
 * - 책은 앱 안 파일로 읽고, 인터넷은 업데이트 확인에만 씀
 * - 책을 읽는 동안은 항상 전체화면. 웹이 setReading으로 알려 줌
 * - 뒤로가기: 시트 닫기 -> 메뉴 닫기 -> 책 닫기 -> 앱 종료 (순서는 웹의 __trialBack이 정함)
 * - 자동 백업: 웹이 JSON을 넘기면 SAF로 고른 폴더에 파일로 씀 (최근 7개, 앱을 지워도 남음)
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private lateinit var root: FrameLayout
    private var reading = false            // 책을 읽는 중이면 전체화면 + 독서 배경색
    private var appColor = Color.parseColor("#202C40")
    private var readColor = appColor
    private var darkIcons = false
    private var pendingBackup: String? = null
    private val prefs by lazy { getSharedPreferences("trial", MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        root = FrameLayout(this)
        root.addView(webView, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        // 전체화면에서 카메라 구멍 자리는 글자가 안 가리게 비우고 바탕색으로 채움
        root.setOnApplyWindowInsetsListener { v, insets ->
            val cut = if (reading && Build.VERSION.SDK_INT >= 28) insets.displayCutout else null
            if (Build.VERSION.SDK_INT >= 28) v.setPadding(cut?.safeInsetLeft ?: 0, cut?.safeInsetTop ?: 0,
                cut?.safeInsetRight ?: 0, cut?.safeInsetBottom ?: 0)
            insets
        }
        setContentView(root)
        applyScreen() // 켤 때 다른 색이 번쩍이지 않게
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            setSupportZoom(false)
        }
        val loader = WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        webView.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                loader.shouldInterceptRequest(request.url)
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    val accept = params.acceptTypes?.joinToString(",") ?: ""
                    val types = if (accept.contains("json")) {
                        arrayOf("application/json", "application/octet-stream", "text/plain")
                    } else {
                        arrayOf("application/epub+zip", "application/pdf", "text/plain",
                            "font/ttf", "font/otf", "font/woff", "font/woff2",
                            "application/octet-stream")
                    }
                    putExtra(Intent.EXTRA_MIME_TYPES, types)
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }
                return try {
                    @Suppress("DEPRECATION") startActivityForResult(intent, REQ_FILE)
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    false
                }
            }
        }
        webView.addJavascriptInterface(Bridge(), "AndroidTrial")
        if (savedInstanceState == null) {
            webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
            webView.postDelayed({ Bridge().checkUpdate(true) }, 3000)
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    /** 막대 색, 바탕색, 전체화면을 지금 상태(읽는 중인지)에 맞춤. 여러 번 불러도 됨 */
    @Suppress("DEPRECATION")
    private fun applyScreen() {
        val c = if (reading) readColor else appColor
        window.setBackgroundDrawable(ColorDrawable(c))
        root.setBackgroundColor(c)
        webView.setBackgroundColor(c)
        window.statusBarColor = c
        window.navigationBarColor = c
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        if (Build.VERSION.SDK_INT >= 28) window.attributes = window.attributes.apply {
            layoutInDisplayCutoutMode = if (reading) WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT
        }
        if (Build.VERSION.SDK_INT >= 30) {
            val controller = window.decorView.windowInsetsController
            val flag = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            controller?.setSystemBarsAppearance(if (darkIcons && !reading) flag else 0, flag)
            if (reading) {
                controller?.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                controller?.hide(WindowInsets.Type.systemBars())
            } else controller?.show(WindowInsets.Type.systemBars())
        } else {
            window.decorView.systemUiVisibility = if (reading) View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                else if (darkIcons) View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                else 0
        }
        root.requestApplyInsets()
    }

    // 다른 앱, 알림창, 물음창, 화면 회전 뒤에도 읽는 중이면 다시 전체화면
    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus && reading) applyScreen()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (reading) applyScreen()
    }

    @Deprecated("시험 앱: 뒤로가기 규약을 한 곳에서 처리")
    override fun onBackPressed() {
        webView.evaluateJavascript("(window.__trialBack&&window.__trialBack())?'1':'0'") { result ->
            if (result != "\"1\"") {
                @Suppress("DEPRECATION") super.onBackPressed()
            }
        }
    }

    override fun onPause() {
        super.onPause()
        webView.evaluateJavascript("window.__trialBackup&&window.__trialBackup('pause')", null)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    @Deprecated("파일·폴더 고르기 결과 받기")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            REQ_FILE -> {
                val callback = fileCallback ?: return
                fileCallback = null
                if (resultCode != RESULT_OK || data == null) {
                    callback.onReceiveValue(null)
                    return
                }
                val uris = mutableListOf<Uri>()
                data.clipData?.let { clip ->
                    for (i in 0 until clip.itemCount) uris.add(clip.getItemAt(i).uri)
                }
                if (uris.isEmpty()) data.data?.let { uris.add(it) }
                callback.onReceiveValue(uris.toTypedArray())
            }
            REQ_TREE -> {
                val uri = data?.data
                if (resultCode == RESULT_OK && uri != null) {
                    contentResolver.takePersistableUriPermission(uri,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                    prefs.edit().putString(KEY_TREE, uri.toString()).apply()
                    val pending = pendingBackup
                    pendingBackup = null
                    if (pending != null) writeBackup(uri, pending)
                    else webView.evaluateJavascript("window.__trialBackup&&window.__trialBackup('manual')", null)
                } else {
                    pendingBackup = null
                    toast("백업 폴더를 고르지 않아 백업 파일을 쓰지 않았어요")
                }
            }
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun setSystemBars(hex: String, lightIcons: Boolean) {
            runOnUiThread { try { appColor = Color.parseColor(hex); darkIcons = lightIcons; applyScreen() } catch (_: Exception) {} }
        }
        /** 책을 열 때 true, 닫을 때 false. hex는 독서 배경색 */
        @JavascriptInterface
        fun setReading(on: Boolean, hex: String) {
            runOnUiThread { try { readColor = Color.parseColor(hex); reading = on; applyScreen() } catch (_: Exception) {} }
        }
        @JavascriptInterface
        fun getVersion(): String = try { packageManager.getPackageInfo(packageName, 0).versionName ?: "" } catch (_: Exception) { "" }
        @JavascriptInterface
        fun exitApp() { runOnUiThread { finish() } }
        @JavascriptInterface
        fun checkUpdate() = checkUpdate(false)

        fun checkUpdate(silent: Boolean) {
            var userAccepted = false
            Thread {
                try {
                    val conn = URL("https://raw.githubusercontent.com/garion1st/viewer-trial/main/update.json?t=${System.currentTimeMillis()}").openConnection() as HttpURLConnection
                    conn.connectTimeout = 10000; conn.readTimeout = 15000
                    conn.instanceFollowRedirects = true; conn.useCaches = false
                    if (conn.responseCode != 200) throw IllegalStateException("HTTP ${conn.responseCode}")
                    val o = JSONObject(conn.inputStream.bufferedReader().readText())
                    val code = o.getInt("versionCode")
                    val cur = packageManager.getPackageInfo(packageName, 0).longVersionCode.toInt()
                    if (code <= cur) { if (!silent) runOnUiThread { toast("이미 최신 버전이에요") }; return@Thread }
                    if (!packageManager.canRequestPackageInstalls()) {
                        val latch = java.util.concurrent.CountDownLatch(1); var go = false
                        runOnUiThread {
                            AlertDialog.Builder(this@MainActivity)
                                .setTitle("귤이가 물어봐요")
                                .setMessage("새 버전이 왔는데 설치 권한이 꺼져 있어요. 설정으로 갈까요?")
                                .setPositiveButton("설정으로 가기") { _, _ -> go = true; latch.countDown() }
                                .setNegativeButton("나중에") { _, _ -> latch.countDown() }
                                .setOnCancelListener { latch.countDown() }.show()
                        }
                        latch.await()
                        if (go) runOnUiThread {
                            startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                        }
                        return@Thread
                    }
                    val proceed = java.util.concurrent.CountDownLatch(1); var ok = false
                    runOnUiThread { AlertDialog.Builder(this@MainActivity).setTitle("귤이가 물어봐요").setMessage("새 버전 v${o.optString("versionName")}가 왔어. 업데이트 할까?").apply { try { val iv = android.widget.ImageView(this@MainActivity); iv.setImageBitmap(android.graphics.BitmapFactory.decodeStream(assets.open("assets/stamp0.webp"))); iv.adjustViewBounds = true; setView(iv) } catch (_: Exception) {} }.setPositiveButton("내려받기") { _, _ -> ok = true; proceed.countDown() }.setNegativeButton("나중에") { _, _ -> proceed.countDown() }.setOnCancelListener { proceed.countDown() }.show() }
                    proceed.await(); if (!ok) return@Thread
                    userAccepted = true
                    val dir = File(cacheDir, "updates").apply { mkdirs() }
                    val part = File(dir, "viewer.apk.part"); val apk = File(dir, "viewer.apk")
                    val dl = URL(o.getString("apkUrl")).openConnection() as HttpURLConnection
                    dl.connectTimeout = 10000; dl.readTimeout = 60000; dl.instanceFollowRedirects = true
                    if (dl.responseCode != 200) throw IllegalStateException("다운로드 HTTP ${dl.responseCode}")
                    val total = dl.contentLengthLong
                    dl.inputStream.use { input -> part.outputStream().use { out ->
                        val buf = ByteArray(65536); var done = 0L; var lastPct = -10
                        while (true) { val n = input.read(buf); if (n < 0) break; out.write(buf, 0, n); done += n
                            if (total > 0) { val pct = (done * 100 / total).toInt()
                                if (pct >= lastPct + 10) { lastPct = pct
                                    runOnUiThread { toast("내려받는 중 $pct%") } } } }
                    } }
                    if (part.length() == 0L) throw IllegalStateException("받은 파일이 비어 있어요")
                    val sha = o.optString("sha256")
                    if (sha.isNotEmpty()) {
                        val md = MessageDigest.getInstance("SHA-256"); part.inputStream().use { val buf = ByteArray(8192); while (true) { val n = it.read(buf); if (n < 0) break; md.update(buf, 0, n) } }; val digest = md.digest()
                            .joinToString("") { "%02x".format(it) }
                        if (!digest.equals(sha, true)) { part.delete(); throw IllegalStateException("파일 검증 실패") }
                    }
                    if (apk.exists()) apk.delete()
                    if (!part.renameTo(apk)) throw IllegalStateException("파일 준비 실패")
                    val uri = FileProvider.getUriForFile(this@MainActivity, "com.example.viewertrial.files", apk)
                    val intent = Intent(Intent.ACTION_VIEW).apply {
                        setDataAndType(uri, "application/vnd.android.package-archive")
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    runOnUiThread { startActivity(intent) }
                } catch (e: Exception) {
                    if (!silent || userAccepted) runOnUiThread { toast("업데이트 실패: ${e.message}") }
                }
            }.start()
        }

        @JavascriptInterface
        fun changeBackupFolder() {
            runOnUiThread {
                pendingBackup = null
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or
                        Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                }
                @Suppress("DEPRECATION") startActivityForResult(intent, REQ_TREE)
            }
        }
        @JavascriptInterface
        fun saveBackup(json: String) {
            runOnUiThread {
                val saved = prefs.getString(KEY_TREE, null)
                if (saved == null) {
                    pendingBackup = json
                    toast("자동 백업 파일을 둘 폴더를 한 번만 골라 주세요")
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                            Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    }
                    @Suppress("DEPRECATION") startActivityForResult(intent, REQ_TREE)
                } else {
                    writeBackup(Uri.parse(saved), json)
                }
            }
        }
    }

    private fun writeBackup(treeUri: Uri, json: String) {
        Thread {
            try {
                val docId = DocumentsContract.getTreeDocumentId(treeUri)
                val dirUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
                val stamp = SimpleDateFormat("yyyyMMdd", Locale.US).format(Date())
                // 그날 파일( (1) 등 포함) 모두 찾기
                val todayFiles = mutableListOf<Uri>()
                val childrenUri0 = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId)
                contentResolver.query(childrenUri0, arrayOf(
                    DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
                    while (cursor.moveToNext()) {
                        val nm = cursor.getString(1) ?: continue
                        if (nm.startsWith("viewer-backup-$stamp")) {
                            todayFiles.add(DocumentsContract.buildDocumentUriUsingTree(treeUri, cursor.getString(0)))
                        }
                    }
                }
                var oldCount = 0
                for (u in todayFiles) {
                    val t = try { contentResolver.openInputStream(u)?.bufferedReader()?.readText() ?: "" } catch (_: Exception) { "" }
                    oldCount = maxOf(oldCount, t.split("\"key\"").size - 1)
                }
                val newCount = json.split("\"key\"").size - 1
                if (oldCount > newCount) {
                    runOnUiThread {
                        toast("기존 백업 기록이 더 많아 덮지 않았어요. 되살리기를 확인해 주세요")
                        webView.evaluateJavascript("window.__backupResult&&window.__backupResult(false,'기존 백업 기록이 더 많음')", null)
                    }
                    return@Thread
                }
                val fileUri = DocumentsContract.createDocument(
                    contentResolver, dirUri, "application/json",
                    "viewer-backup-$stamp.tmp.json")
                    ?: throw IllegalStateException("파일을 만들지 못함")
                contentResolver.openOutputStream(fileUri)?.use { out ->
                    out.write(json.toByteArray(Charsets.UTF_8))
                } ?: throw IllegalStateException("파일을 열지 못함")
                // 다 쓴 뒤 그날 옛것을 지우고 임시 파일을 정식 이름으로
                for (u in todayFiles) {
                    try { DocumentsContract.deleteDocument(contentResolver, u) } catch (_: Exception) {}
                }
                try { DocumentsContract.renameDocument(contentResolver, fileUri, "viewer-backup-$stamp.json") } catch (_: Exception) {}
                pruneBackups(treeUri, docId)
                runOnUiThread { webView.evaluateJavascript("window.__backupResult&&window.__backupResult(true,'')", null) }
            } catch (e: Exception) {
                runOnUiThread {
                    toast("자동 백업 실패: ${e.message}")
                    webView.evaluateJavascript("window.__backupResult&&window.__backupResult(false,'쓰기 실패')", null)
                }
            }
        }.start()
    }

    private fun pruneBackups(treeUri: Uri, docId: String) {
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId)
        val byDate = mutableMapOf<String, MutableList<Pair<String, Uri>>>()
        contentResolver.query(childrenUri, arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
            while (cursor.moveToNext()) {
                val id = cursor.getString(0)
                val name = cursor.getString(1) ?: continue
                val m = Regex("^viewer-backup-(\\d{8}).*\\.json$").find(name) ?: continue
                byDate.getOrPut(m.groupValues[1]) { mutableListOf() }
                    .add(name to DocumentsContract.buildDocumentUriUsingTree(treeUri, id))
            }
        }
        val dates = byDate.keys.sortedDescending()
        for ((i, date) in dates.withIndex()) {
            val files = byDate[date]!!.sortedBy { it.first }
            // 하루에 하나(정식 이름 우선), 날짜는 7개까지
            val keep = if (i < 7) files.firstOrNull { it.first == "viewer-backup-$date.json" } ?: files.first() else null
            for (f in files) {
                if (keep != null && f.second == keep.second) continue
                try { DocumentsContract.deleteDocument(contentResolver, f.second) } catch (_: Exception) {}
            }
        }
    }

    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    companion object {
        private const val REQ_FILE = 1001
        private const val REQ_TREE = 1002
        private const val KEY_TREE = "backupTreeUri"
    }
}
