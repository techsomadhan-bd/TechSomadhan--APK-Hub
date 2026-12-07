package bd.techsomadhan.installer

import android.app.Activity
import android.app.AlertDialog
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.documentfile.provider.DocumentFile
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.Locale
import java.util.zip.ZipInputStream

class MainActivity : Activity() {
    private val pickRequest = 4101
    private val permissionRequest = 4102
    private val obbTreeRequest = 4103
    private val installAction = "bd.techsomadhan.installer.INSTALL_STATUS"
    private val maxBytes = 2L * 1024L * 1024L * 1024L
    private val maxArchiveEntries = 150
    private lateinit var statusText: TextView
    private lateinit var progress: ProgressBar
    private var preparedInstall: PreparedInstall? = null
    private var receiverRegistered = false

    private val installReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent == null) return
            when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
                PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                    val confirmation = if (Build.VERSION.SDK_INT >= 33)
                        intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
                    else {
                        @Suppress("DEPRECATION")
                        intent.getParcelableExtra(Intent.EXTRA_INTENT)
                    }
                    confirmation?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    if (confirmation != null) startActivity(confirmation)
                }
                PackageInstaller.STATUS_SUCCESS -> {
                    progress.visibility = View.GONE
                    statusText.text = "Install completed successfully."
                    Toast.makeText(this@MainActivity, "App installed", Toast.LENGTH_LONG).show()
                    offerObbCopy()
                }
                else -> {
                    progress.visibility = View.GONE
                    val reason = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "Android could not complete this installation."
                    statusText.text = "Installation stopped: " + reason
                    Toast.makeText(this@MainActivity, reason, Toast.LENGTH_LONG).show()
                    unregisterInstallReceiver()
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        buildScreen()
        consumeIncomingIntent(intent)
    }

    private fun buildScreen() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(24), dp(28), dp(24), dp(24))
            setBackgroundColor(android.graphics.Color.rgb(11, 15, 25))
        }
        val brand = TextView(this).apply {
            text = "TechSomadhan"
            textSize = 27f
            setTextColor(android.graphics.Color.rgb(16, 185, 129))
            gravity = Gravity.CENTER
            typeface = android.graphics.Typeface.DEFAULT_BOLD
        }
        val title = TextView(this).apply {
            text = "Universal App Installer"
            textSize = 21f
            setTextColor(android.graphics.Color.WHITE)
            gravity = Gravity.CENTER
            setPadding(0, dp(10), 0, dp(6))
            typeface = android.graphics.Typeface.DEFAULT_BOLD
        }
        val description = TextView(this).apply {
            text = "Install APK, XAPK, APKM and APKS packages. Choose a file or open a package shared from your browser or file manager."
            textSize = 14f
            setTextColor(android.graphics.Color.rgb(185, 195, 210))
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, dp(22))
        }
        val button = Button(this).apply {
            text = "Choose app package"
            isAllCaps = false
            setOnClickListener { choosePackage() }
        }
        progress = ProgressBar(this).apply { visibility = View.GONE }
        statusText = TextView(this).apply {
            text = "Ready. Select an app package to begin."
            textSize = 14f
            setTextColor(android.graphics.Color.WHITE)
            gravity = Gravity.CENTER
            setPadding(0, dp(20), 0, dp(18))
        }
        val note = TextView(this).apply {
            text = "Android will show its own install confirmation. Allow Install unknown apps for this installer when prompted. Only install files from publishers you trust."
            textSize = 12f
            setTextColor(android.graphics.Color.rgb(148, 163, 184))
            gravity = Gravity.CENTER
        }
        root.addView(brand, matchWrap())
        root.addView(title, matchWrap())
        root.addView(description, matchWrap())
        root.addView(button, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52)))
        root.addView(progress, LinearLayout.LayoutParams(dp(44), dp(44)).apply { topMargin = dp(18) })
        root.addView(statusText, matchWrap())
        root.addView(note, matchWrap())
        setContentView(root)
    }

    private fun choosePackage() {
        val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivityForResult(picker, pickRequest)
    }

    private fun consumeIncomingIntent(incoming: Intent?) {
        if (incoming == null) return
        val uri = when (incoming.action) {
            Intent.ACTION_SEND -> if (Build.VERSION.SDK_INT >= 33)
                incoming.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
            else {
                @Suppress("DEPRECATION")
                incoming.getParcelableExtra(Intent.EXTRA_STREAM)
            }
            Intent.ACTION_VIEW -> incoming.data
            else -> null
        }
        if (uri != null) preparePackage(uri)
    }

    @Deprecated("Used for Android 8+ activity result compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (resultCode != RESULT_OK) {
            if (requestCode == permissionRequest) statusText.text = "Enable Allow from this source, then try again."
            return
        }
        when (requestCode) {
            pickRequest -> data?.data?.let { preparePackage(it) }
            permissionRequest -> {
                val pending = preparedInstall
                if (pending != null && packageManager.canRequestPackageInstalls()) beginInstall(pending)
                else statusText.text = "Install permission was not enabled."
            }
            obbTreeRequest -> data?.data?.let { copyObbFiles(it) }
        }
    }

    private fun preparePackage(uri: Uri) {
        progress.visibility = View.VISIBLE
        statusText.text = "Reading package and checking its contents…"
        Thread {
            try {
                val name = displayName(uri).lowercase(Locale.ROOT)
                val stage = File(cacheDir, "package_" + System.currentTimeMillis()).apply { mkdirs() }
                val prepared = if (name.endsWith(".apk")) {
                    val apk = File(stage, "input.apk")
                    contentResolver.openInputStream(uri)?.use { input ->
                        FileOutputStream(apk).use { output ->
                            val buffer = ByteArray(64 * 1024)
                            var total = 0L
                            while (true) {
                                val read = input.read(buffer)
                                if (read < 0) break
                                total += read
                                if (total > maxBytes) throw IllegalArgumentException("The selected APK is too large.")
                                output.write(buffer, 0, read)
                            }
                        }
                    } ?: throw IllegalArgumentException("Could not read the selected file.")
                    validateApks(listOf(apk), emptyList(), stage)
                } else if (listOf(".xapk", ".apkm", ".apks", ".zip").any { name.endsWith(it) }) {
                    val archive = File(stage, "input.package")
                    contentResolver.openInputStream(uri)?.use { input ->
                        FileOutputStream(archive).use { output ->
                            val buffer = ByteArray(64 * 1024)
                            var total = 0L
                            while (true) {
                                val read = input.read(buffer)
                                if (read < 0) break
                                total += read
                                if (total > maxBytes) throw IllegalArgumentException("Archive exceeds the 2 GB safety limit.")
                                output.write(buffer, 0, read)
                            }
                        }
                    } ?: throw IllegalArgumentException("Could not read the selected archive.")
                    extractArchive(archive, stage)
                } else {
                    throw IllegalArgumentException("Unsupported file. Select APK, XAPK, APKM or APKS.")
                }
                runOnUiThread {
                    preparedInstall = prepared
                    progress.visibility = View.GONE
                    statusText.text = "Ready to install " + prepared.packageName + " (" + prepared.apkFiles.size + " APK file(s))."
                    requestInstallPermissionOrStart(prepared)
                }
            } catch (error: Exception) {
                runOnUiThread {
                    progress.visibility = View.GONE
                    statusText.text = error.message ?: "Could not read this package."
                    Toast.makeText(this, statusText.text, Toast.LENGTH_LONG).show()
                }
            }
        }.start()
    }

    private fun extractArchive(archive: File, stage: File): PreparedInstall {
        val apks = mutableListOf<Pair<String, File>>()
        val obbs = mutableListOf<File>()
        var expanded = 0L
        var count = 0
        ZipInputStream(FileInputStream(archive)).use { zip ->
            while (true) {
                val entry = zip.nextEntry ?: break
                if (entry.isDirectory) continue
                count++
                if (count > maxArchiveEntries) throw IllegalArgumentException("Archive has too many files.")
                val path = entry.name.replace('\\', '/')
                val extension = path.substringAfterLast('.', "").lowercase(Locale.ROOT)
                if (extension != "apk" && extension != "obb") continue
                val output = File(stage, "entry_" + count + "." + extension)
                FileOutputStream(output).use { stream ->
                    val buffer = ByteArray(64 * 1024)
                    while (true) {
                        val read = zip.read(buffer)
                        if (read < 0) break
                        expanded += read
                        if (expanded > maxBytes) throw IllegalArgumentException("Unpacked files exceed the 2 GB safety limit.")
                        stream.write(buffer, 0, read)
                    }
                }
                if (extension == "apk") apks.add(path to output) else obbs.add(output)
                zip.closeEntry()
            }
        }
        if (apks.isEmpty()) throw IllegalArgumentException("No APK files were found inside this archive.")
        // Keep root-level base.apk together with any split APKs stored under splits/.
        // validateApks() rejects competing base APK variants and mismatched packages.
        return validateApks(apks.map { it.second }, obbs, stage)
    }

    private fun validateApks(files: List<File>, obbs: List<File>, stage: File): PreparedInstall {
        val records: List<Triple<File, String, String?>> = files.map { file: File ->
            @Suppress("DEPRECATION")
            val info: android.content.pm.PackageInfo = packageManager.getPackageArchiveInfo(file.absolutePath, 0)
                ?: throw IllegalArgumentException("One APK file is invalid or unreadable.")
            val pkg: String = info.packageName ?: throw IllegalArgumentException("An APK has no package ID.")
            val splitNames: Array<String> = info.splitNames ?: emptyArray()
            if (splitNames.size > 1) throw IllegalArgumentException("An APK entry contains unexpected multiple split names.")
            val splitName: String? = splitNames.firstOrNull()
            Triple(file, pkg, splitName)
        }
        val packages = records.map { it.second }.distinct()
        if (packages.size != 1) throw IllegalArgumentException("This archive contains APKs for more than one app.")
        val bases = records.filter { it.third.isNullOrBlank() }
        if (bases.size != 1) throw IllegalArgumentException("A compatible split set needs exactly one base APK. Try a device-specific or universal package.")
        val splitNames = records.mapNotNull { it.third }
        if (splitNames.size != splitNames.distinct().size) throw IllegalArgumentException("The archive contains duplicate split APKs.")
        @Suppress("DEPRECATION")
        val versions = records.map { packageManager.getPackageArchiveInfo(it.first.absolutePath, 0)?.versionCode ?: -1 }.distinct()
        if (versions.size != 1 || versions.first() < 0) throw IllegalArgumentException("APK files do not share the same app version.")
        val ordered = bases + records.filter { !it.third.isNullOrBlank() }
        return PreparedInstall(packages.first(), ordered.map { it.first }, ordered.map { it.third }, obbs, stage)
    }

    private fun requestInstallPermissionOrStart(prepared: PreparedInstall) {
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            AlertDialog.Builder(this)
                .setTitle("Allow app installation")
                .setMessage("Android requires permission for this installer. Enable Allow from this source on the next screen.")
                .setPositiveButton("Open settings") { _, _ ->
                    startActivityForResult(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + packageName)), permissionRequest)
                }
                .setNegativeButton("Cancel", null)
                .show()
        } else beginInstall(prepared)
    }

    private fun beginInstall(prepared: PreparedInstall) {
        try {
            progress.visibility = View.VISIBLE
            statusText.text = "Sending package to Android installer…"
            val installer = packageManager.packageInstaller
            val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
            params.setAppPackageName(prepared.packageName)
            params.setSize(prepared.apkFiles.sumOf { it.length() })
            val sessionId = installer.createSession(params)
            installer.openSession(sessionId).use { session ->
                prepared.apkFiles.forEachIndexed { index, file ->
                    val split = prepared.splitNames[index]
                    val installName = if (split.isNullOrBlank()) "base.apk" else {
                        if (!split.matches(Regex("[A-Za-z0-9_.-]{1,180}"))) throw IllegalArgumentException("An APK split has an invalid name.")
                        split + ".apk"
                    }
                    session.openWrite(installName, 0, file.length()).use { output ->
                        FileInputStream(file).use { input -> input.copyTo(output, 64 * 1024) }
                        session.fsync(output)
                    }
                }
                registerInstallReceiver()
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
                val pending = PendingIntent.getBroadcast(this, sessionId, Intent(installAction).setPackage(packageName), flags)
                session.commit(pending.intentSender)
            }
            statusText.text = "Android's confirmation screen should appear now."
        } catch (error: Exception) {
            progress.visibility = View.GONE
            statusText.text = error.message ?: "Could not start installation."
            Toast.makeText(this, statusText.text, Toast.LENGTH_LONG).show()
        }
    }

    private fun registerInstallReceiver() {
        if (receiverRegistered) return
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(installReceiver, IntentFilter(installAction), Context.RECEIVER_NOT_EXPORTED)
        else {
            @Suppress("DEPRECATION")
            registerReceiver(installReceiver, IntentFilter(installAction))
        }
        receiverRegistered = true
    }

    private fun unregisterInstallReceiver() {
        if (receiverRegistered) {
            try { unregisterReceiver(installReceiver) } catch (_: Exception) { }
            receiverRegistered = false
        }
    }

    private fun offerObbCopy() {
        val obbs = preparedInstall?.obbFiles.orEmpty()
        if (obbs.isEmpty()) { unregisterInstallReceiver(); return }
        AlertDialog.Builder(this)
            .setTitle("Extra game data found")
            .setMessage("This package includes OBB data. Android restricts Android/obb on some devices. You can choose a folder and copy the data there.")
            .setPositiveButton("Choose folder") { _, _ -> startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), obbTreeRequest) }
            .setNegativeButton("Not now") { _, _ -> unregisterInstallReceiver() }
            .show()
    }

    private fun copyObbFiles(treeUri: Uri) {
        val prepared = preparedInstall ?: return
        Thread {
            try {
                val root = DocumentFile.fromTreeUri(this, treeUri) ?: throw IllegalArgumentException("Could not open the selected folder.")
                val appFolder = root.findFile(prepared.packageName) ?: root.createDirectory(prepared.packageName)
                    ?: throw IllegalArgumentException("Could not create the app data folder.")
                prepared.obbFiles.forEach { file ->
                    val old = appFolder.findFile(file.name)
                    old?.delete()
                    val destination = appFolder.createFile("application/octet-stream", file.name)
                        ?: throw IllegalArgumentException("Could not create " + file.name + ".")
                    contentResolver.openOutputStream(destination.uri)?.use { output ->
                        FileInputStream(file).use { input -> input.copyTo(output, 64 * 1024) }
                    } ?: throw IllegalArgumentException("Could not write " + file.name + ".")
                }
                runOnUiThread {
                    statusText.text = "Copied " + prepared.obbFiles.size + " OBB file(s)."
                    Toast.makeText(this, "Game data copied", Toast.LENGTH_LONG).show()
                    unregisterInstallReceiver()
                }
            } catch (error: Exception) {
                runOnUiThread {
                    statusText.text = "OBB copy could not finish: " + (error.message ?: "unknown error")
                    unregisterInstallReceiver()
                }
            }
        }.start()
    }

    private fun displayName(uri: Uri): String {
        var name = uri.lastPathSegment ?: "package.apk"
        contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (index >= 0) name = cursor.getString(index) ?: name
            }
        }
        return name
    }

    private fun matchWrap() = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        consumeIncomingIntent(intent)
    }

    override fun onDestroy() {
        unregisterInstallReceiver()
        super.onDestroy()
    }

    private data class PreparedInstall(
        val packageName: String,
        val apkFiles: List<File>,
        val splitNames: List<String?>,
        val obbFiles: List<File>,
        val stageDir: File
    )
}
