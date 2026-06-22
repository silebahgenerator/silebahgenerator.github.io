// =========================================================================
// BACKEND GOOGLE APPS SCRIPT (GAS) - EDUDIGITAL INTEGRASI FOONTE, EMAIL & API KEY
// =========================================================================

const FOONTE_TOKEN = "aaazmnduBG1x1xYMDJ5Q"; // Ganti dengan Token Foonte Anda
const SHEET_NAME = "Users"; // Ganti jika nama sheet database Anda berbeda

// Pemetaan Kolom Google Sheets (1-indexed: Kolom A = 1, Kolom B = 2, dst)
const COL_TIMESTAMP = 1;       // Kolom A
const COL_USERNAME = 2;        // Kolom B
const COL_PASSWORD = 3;        // Kolom C
const COL_EMAIL = 4;           // Kolom D
const COL_WA = 5;              // Kolom E
const COL_ROLE = 6;            // Kolom F
const COL_STATUS_ACC = 7;      // Kolom G
const COL_MASA_AKTIF = 8;      // Kolom H (Expiry Date)
const COL_LAST_ACTIVE = 9;     // Kolom I (Aktivitas Terakhir)
const COL_ACC_DATE = 10;       // Kolom J (Tanggal Disetujui)
const COL_GEMINI_API_KEY = 11; // Kolom K (Gemini API Key Peserta)

// FUNGSI 1: Setup Database & Upgrade (Menambahkan Kolom Tanggal Disetujui & Gemini API Key + GeneratorKeys)
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  let msg = "";

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    // Buat Header Kolom Baru (Total 11 Kolom)
    sheet.appendRow(["Timestamp", "Username", "Password", "Email", "WhatsApp", "Role", "Status_ACC", "Masa_Aktif", "Last_Active", "Tanggal_Disetujui", "Gemini_API_Key"]);

    const headerRange = sheet.getRange("A1:K1");
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#d0e0e3");

    // Akun Admin Default
    sheet.appendRow([new Date(), "admin", "admin2026", "admin@web.com", "-", "Admin", "Aktif", "Unlimited", new Date().toISOString(), "-", "-"]);
    msg = "Database baru berhasil dibuat dengan 11 kolom.";
  } else {
    // Tambahkan kolom baru di K1 jika belum ada
    sheet.getRange("J1").setValue("Tanggal_Disetujui");
    sheet.getRange("K1").setValue("Gemini_API_Key");
    const headerRange = sheet.getRange("A1:K1");
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#d0e0e3");
    msg = "Database berhasil di-upgrade! Header Gemini_API_Key ditambahkan di Kolom K.";
  }

  // Inisialisasi Sheet GeneratorKeys jika belum ada
  let keysSheet = ss.getSheetByName("GeneratorKeys");
  if (!keysSheet) {
    keysSheet = ss.insertSheet("GeneratorKeys");
    keysSheet.appendRow(["key", "type", "status", "used_by", "created_date", "used_date"]);
    const keysHeaderRange = keysSheet.getRange("A1:F1");
    keysHeaderRange.setFontWeight("bold");
    keysHeaderRange.setBackground("#d0e0e3");
    msg += " Sheet GeneratorKeys juga berhasil dibuat.";
  }

  // Inisialisasi Sheet ActivityLog jika belum ada
  let logSheet = ss.getSheetByName("ActivityLog");
  if (!logSheet) {
    logSheet = ss.insertSheet("ActivityLog");
    logSheet.appendRow(["Timestamp", "Username", "Feature"]);
    const logHeaderRange = logSheet.getRange("A1:C1");
    logHeaderRange.setFontWeight("bold");
    logHeaderRange.setBackground("#d0e0e3");
    msg += " Sheet ActivityLog juga berhasil dibuat.";
  }

  return msg;
}

// FUNGSI 2: Menangani Request POST dari Frontend
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;

    if (action === "login") {
      return handleLogin(data.username, data.password);
    } else if (action === "register") {
      return handleRegister(data);
    } else if (action === "get_users") {
      return handleGetUsers(data.adminUser);
    } else if (action === "acc_user") {
      return handleAccUser(data.targetUser);
    } else if (action === "set_expiry") {
      return handleSetExpiry(data.targetUser, data.days);
    } else if (action === "toggle_status") {
      return handleToggleStatus(data.targetUser, data.status);
    } else if (action === "delete_user") {
      return handleDeleteUser(data.targetUser);
    } else if (action === "save_api_key") {
      return handleSaveApiKey(data.targetUser, data.apiKey);
    } else if (action === "generate_key") {
      return handleGenerateKey(data.type, data.adminUser);
    } else if (action === "use_key") {
      return handleUseKey(data.key, data.username, data.type);
    } else if (action === "get_keys") {
      return handleGetKeys(data.adminUser);
    } else if (action === "delete_key") {
      return handleDeleteKey(data.key, data.adminUser);
    } else if (action === "reactivate_key") {
      return handleReactivateKey(data.key, data.adminUser);
    } else if (action === "log_activity") {
      return handleLogActivity(data.username, data.feature);
    } else if (action === "get_activity_stats") {
      return handleGetActivityStats(data.adminUser);
    } else {
      return sendResponse({ status: "error", message: "Action tidak dikenali." });
    }
  } catch (err) {
    return sendResponse({ status: "error", message: "Terjadi kesalahan server: " + err.message });
  }
}

// FUNGSI BARU: Mencatat Aktivitas Penggunaan Fitur/Kartu oleh Pengguna
function handleLogActivity(username, feature) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let logSheet = ss.getSheetByName("ActivityLog");
  if (!logSheet) {
    logSheet = ss.insertSheet("ActivityLog");
    logSheet.appendRow(["Timestamp", "Username", "Feature"]);
    const logHeaderRange = logSheet.getRange("A1:C1");
    logHeaderRange.setFontWeight("bold");
    logHeaderRange.setBackground("#d0e0e3");
  }

  const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT+7", "dd/MM/yyyy HH:mm:ss");
  logSheet.appendRow([todayStr, username, feature]);
  return sendResponse({ status: "success", message: "Aktivitas berhasil dicatat." });
}

// FUNGSI BARU: Mengambil Riwayat Aktivitas & Statistik Penggunaan (Admin)
function handleGetActivityStats(adminUser) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let logSheet = ss.getSheetByName("ActivityLog");
  if (!logSheet) {
    return sendResponse({ status: "success", stats: {}, logs: [] });
  }

  const data = logSheet.getDataRange().getValues();
  const stats = {};
  const logs = [];

  for (let i = 1; i < data.length; i++) {
    const timestamp = data[i][0];
    const username = data[i][1];
    const feature = data[i][2];

    if (username && feature) {
      if (!stats[feature]) {
        stats[feature] = 0;
      }
      stats[feature]++;

      logs.push({
        timestamp: timestamp,
        username: username,
        feature: feature
      });
    }
  }

  // Urutkan log dari yang terbaru
  logs.reverse();

  // Batasi maksimal 5000 log terbaru
  const limitedLogs = logs.slice(0, 5000);

  return sendResponse({ status: "success", stats: stats, logs: limitedLogs });
}

// FUNGSI 3: Logika Registrasi & Registrasi Ulang (Menimpa Akun Expired) + Notif WA & Email
function handleRegister(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const dataValues = sheet.getDataRange().getValues();
  const username = data.username.trim();
  const password = data.password;
  const email = data.email.trim();
  let wa = data.wa.trim();

  if (wa.startsWith("0")) {
    wa = "62" + wa.slice(1);
  } else if (wa.startsWith("+")) {
    wa = wa.slice(1);
  }

  let existingRow = -1;
  for (let i = 1; i < dataValues.length; i++) {
    if (dataValues[i][COL_USERNAME - 1].toString().toLowerCase() === username.toLowerCase()) {
      existingRow = i + 1;
      break;
    }
  }

  if (existingRow !== -1) {
    const currentStatus = sheet.getRange(existingRow, COL_STATUS_ACC).getValue();

    if (currentStatus === "Expired") {
      sheet.getRange(existingRow, COL_PASSWORD).setValue(password);
      sheet.getRange(existingRow, COL_EMAIL).setValue(email);
      sheet.getRange(existingRow, COL_WA).setValue(wa);
      sheet.getRange(existingRow, COL_STATUS_ACC).setValue("Pending");
      sheet.getRange(existingRow, COL_TIMESTAMP).setValue(new Date().toLocaleString("id-ID"));
      sheet.getRange(existingRow, COL_MASA_AKTIF).setValue("-");
      sheet.getRange(existingRow, COL_LAST_ACTIVE).setValue("-");
      sheet.getRange(existingRow, COL_ACC_DATE).setValue("-");
      sheet.getRange(existingRow, COL_ROLE).setValue("User");
      sheet.getRange(existingRow, COL_GEMINI_API_KEY).setValue("-"); // Reset key

      // Kirim Notifikasi WA
      const waMsg = `📝 *Pendaftaran EduDigital Diterima* 📝\n\nHalo *${username}*,\n\nPengajuan *Registrasi Ulang* akun Anda telah kami terima dan saat ini sedang menunggu persetujuan (ACC) Admin.\n\nSistem akan mengirim pesan WhatsApp kembali saat akun Anda telah aktif.`;
      sendWhatsApp(wa, waMsg);

      // Kirim Notifikasi Email
      const emailSubject = "[EduDigital] Pengajuan Registrasi Ulang Diterima";
      const emailBody = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #059669;">📝 Pendaftaran Ulang Diterima</h2>
          <p>Halo <strong>${username}</strong>,</p>
          <p>Pengajuan registrasi ulang akun Anda di platform EduDigital telah berhasil kami terima.</p>
          <p>Saat ini akun Anda sedang dalam tahap antrean persetujuan (ACC) oleh Administrator.</p>
          <p>Kami akan mengirimkan email konfirmasi baru setelah akun Anda diaktifkan kembali.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666;">EduDigital System - Otomatisasi Google Apps Script</p>
        </div>
      `;
      sendEmailNotification(email, emailSubject, emailBody);

      return sendResponse({ status: "success", message: "Registrasi ulang berhasil. Menunggu ACC admin." });
    } else {
      return sendResponse({ status: "error", message: "Username sudah terdaftar! Pilih username lain." });
    }
  }

  sheet.appendRow([
    new Date().toLocaleString("id-ID"),
    username,
    password,
    email,
    wa,
    "User",
    "Pending",
    "-",
    "-",
    "-",
    "-" // Gemini API Key kosong di awal
  ]);

  // Kirim Notifikasi WA
  const waMsg = `📝 *Pendaftaran EduDigital Diterima* 📝\n\nHalo *${username}*,\n\nTerima kasih telah mendaftar di EduDigital.\nPendaftaran Anda telah masuk dan saat ini sedang *Menunggu Persetujuan (ACC) Admin*.\n\nKami akan menginfokan kembali kepada Anda via WhatsApp setelah akun Anda disetujui dan diaktifkan oleh Admin.`;
  sendWhatsApp(wa, waMsg);

  // Kirim Notifikasi Email
  const emailSubject = "[EduDigital] Pendaftaran Akun Baru Diterima";
  const emailBody = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
      <h2 style="color: #059669;">📝 Pendaftaran Akun Diterima</h2>
      <p>Halo <strong>${username}</strong>,</p>
      <p>Terima kasih telah mendaftar di EduDigital.</p>
      <p>Pendaftaran Anda telah tercatat pada sistem database kami dan saat ini sedang menunggu persetujuan (ACC) dari Administrator.</p>
      <p>Anda akan menerima notifikasi email baru apabila akses pembelajaran Anda telah diaktifkan.</p>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
      <p style="font-size: 12px; color: #666;">EduDigital System - Otomatisasi Google Apps Script</p>
    </div>
  `;
  sendEmailNotification(email, emailSubject, emailBody);

  return sendResponse({ status: "success", message: "Registrasi berhasil, menunggu ACC." });
}

// FUNGSI 4: Logika Login (Mengembalikan gemini_api_key & unlockedModules ke Frontend)
function handleLogin(username, password) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return sendResponse({ status: "error", message: "Database belum di-setup." });

  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    const dbUser = data[i][COL_USERNAME - 1].toString();
    const dbPass = data[i][COL_PASSWORD - 1].toString();
    const dbRole = data[i][COL_ROLE - 1].toString();
    const dbStatus = data[i][COL_STATUS_ACC - 1].toString();
    const dbExpiry = data[i][COL_MASA_AKTIF - 1].toString();
    const dbEmail = data[i][COL_EMAIL - 1].toString();
    const dbApiKey = data[i][COL_GEMINI_API_KEY - 1] ? data[i][COL_GEMINI_API_KEY - 1].toString() : "";

    if (dbUser.toLowerCase() === username.trim().toLowerCase() && dbPass === password) {
      if (dbStatus === "Nonaktif") {
        return sendResponse({ status: "error", message: "Akun Anda telah DINONAKTIFKAN oleh Admin. Anda tidak dapat melakukan login." });
      }

      if (dbStatus === "Pending") {
        return sendResponse({ status: "error", message: "Akun Anda MENUNGGU PERSETUJUAN (ACC) oleh Admin." });
      }

      // Ambil daftar modul yang berhasil diaktivasi oleh user ini (yang belum kedaluwarsa)
      var unlockedModules = [];
      const keysSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("GeneratorKeys");
      if (keysSheet) {
        var keysData = keysSheet.getDataRange().getValues();
        var nowTime = new Date().getTime();
        for (var j = 1; j < keysData.length; j++) {
          if (keysData[j][2].toString() === "Digunakan" && keysData[j][3].toString().toLowerCase() === username.toLowerCase()) {
            var createdDateStr = keysData[j][4];
            var isKeyExpired = false;
            if (createdDateStr && createdDateStr !== "-") {
              try {
                var parts = createdDateStr.toString().split(" ");
                var dateParts = parts[0].split("/");
                var day = parseInt(dateParts[0], 10);
                var month = parseInt(dateParts[1], 10) - 1;
                var year = parseInt(dateParts[2], 10);

                var hour = 0, min = 0, sec = 0;
                if (parts.length > 1) {
                  var timeParts = parts[1].split(":");
                  hour = parseInt(timeParts[0], 10);
                  min = parseInt(timeParts[1], 10);
                  sec = parseInt(timeParts[2], 10);
                }

                var createdDate = new Date(year, month, day, hour, min, sec);
                var expiryTime = createdDate.getTime() + (30 * 24 * 60 * 60 * 1000);
                if (nowTime > expiryTime) {
                  isKeyExpired = true;
                }
              } catch (err) {
                // Abaikan error parsing tanggal
              }
            }

            if (!isKeyExpired) {
              unlockedModules.push(keysData[j][1].toString());
            }
          }
        }
      }

      // Cek apakah Admin (Admin langsung lolos dan terbuka semua modul API Key)
      if (dbRole === "Admin") {
        sheet.getRange(i + 1, COL_LAST_ACTIVE).setValue(new Date().toISOString());
        return sendResponse({
          status: "success",
          role: "Admin",
          gemini_api_key: dbApiKey !== "-" ? dbApiKey : "",
          unlockedModules: ["modul-ajar-api", "kelengkapan-modul-api", "modul-kokulikuler"],
          message: "Login Berhasil"
        });
      }

      if (dbRole !== "Admin" && dbExpiry !== "-" && dbExpiry !== "Unlimited") {
        const expiryDate = new Date(dbExpiry);
        const now = new Date();

        if (now > expiryDate || dbStatus === "Expired") {
          sheet.getRange(i + 1, COL_STATUS_ACC).setValue("Expired");

          if (dbStatus !== "Expired") {
            const waNumber = data[i][COL_WA - 1].toString();
            sendWhatsApp(waNumber, `⚠️ *Pemberitahuan EduDigital* ⚠️\n\nHalo *${dbUser}*,\n\nMasa aktif akun Anda telah habis (0 hari).\nSesuai ketentuan, Anda dipersilakan melakukan *Registrasi Ulang* untuk mengaktifkan kembali akun Anda.\n\nTerima Kasih.`);
            sendExpiryEmail(dbEmail, dbUser);
          }

          return sendResponse({ status: "expired", message: "Masa aktif habis." });
        }
      }

      if (dbStatus === "Expired") {
        return sendResponse({ status: "expired", message: "Masa aktif habis." });
      }

      sheet.getRange(i + 1, COL_LAST_ACTIVE).setValue(new Date().toISOString());

      // Kirim status sukses beserta api key tersimpan dan modul yang terbuka ke frontend
      return sendResponse({
        status: "success",
        role: dbRole,
        gemini_api_key: dbApiKey !== "-" ? dbApiKey : "",
        unlockedModules: unlockedModules,
        message: "Login Berhasil"
      });
    }
  }

  return sendResponse({ status: "error", message: "Username atau Password salah." });
}

// FUNGSI 5: Get Users List
function handleGetUsers(adminUser) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();
  let usersList = [];
  const now = new Date();

  for (let i = 1; i < data.length; i++) {
    let role = data[i][COL_ROLE - 1] ? data[i][COL_ROLE - 1].toString() : "User";
    let status = data[i][COL_STATUS_ACC - 1] ? data[i][COL_STATUS_ACC - 1].toString() : "Pending";
    let expiryStr = data[i][COL_MASA_AKTIF - 1] ? data[i][COL_MASA_AKTIF - 1].toString() : "-";
    let lastActiveStr = data[i][COL_LAST_ACTIVE - 1] ? data[i][COL_LAST_ACTIVE - 1].toString() : "-";
    let accDateStr = data[i][COL_ACC_DATE - 1] ? data[i][COL_ACC_DATE - 1].toString() : "-";

    let isOnline = false;
    if (lastActiveStr && lastActiveStr !== "-") {
      try {
        let lastActiveDate = new Date(lastActiveStr);
        if (!isNaN(lastActiveDate.getTime())) {
          let diffMinutes = Math.floor((now - lastActiveDate) / 60000);
          if (diffMinutes <= 15) isOnline = true;
        }
      } catch (e) { }
    }

    let isExpired = false;
    if (expiryStr !== "-" && expiryStr !== "Unlimited" && expiryStr !== "") {
      try {
        let expDate = new Date(expiryStr);
        if (!isNaN(expDate.getTime())) {
          if (now > expDate) isExpired = true;
        }
      } catch (e) { }
    }

    let regDateDisplay = "-";
    let rawRegDate = data[i][COL_TIMESTAMP - 1];
    if (rawRegDate && rawRegDate.toString().trim() !== "") {
      try {
        let regDate = new Date(rawRegDate);
        if (!isNaN(regDate.getTime())) {
          regDateDisplay = regDate.toLocaleDateString('id-ID');
        } else {
          regDateDisplay = rawRegDate.toString();
        }
      } catch (e) {
        regDateDisplay = rawRegDate.toString();
      }
    }

    usersList.push({
      reg_date: regDateDisplay,
      username: data[i][COL_USERNAME - 1] ? data[i][COL_USERNAME - 1].toString() : "-",
      email: data[i][COL_EMAIL - 1] ? data[i][COL_EMAIL - 1].toString() : "-",
      wa: data[i][COL_WA - 1] ? data[i][COL_WA - 1].toString() : "-",
      role: role,
      status_acc: status,
      expiry_date: expiryStr !== "" ? expiryStr : "-",
      acc_date: accDateStr,
      is_expired: isExpired,
      is_online: isOnline
    });
  }

  return sendResponse({ status: "success", data: usersList });
}

// FUNGSI 6: Admin ACC User (Set Aktif & 30 Hari + Notif WA & Email)
function handleAccUser(targetUser) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][COL_USERNAME - 1].toString().toLowerCase() === targetUser.toLowerCase()) {
      const today = new Date();
      const expiry = new Date();
      expiry.setDate(today.getDate() + 30);

      const accDateStr = formatDate(today);
      const expiryIsoStr = expiry.toISOString();
      const expiryDateStr = formatDate(expiry);

      sheet.getRange(i + 1, COL_STATUS_ACC).setValue("Aktif");
      sheet.getRange(i + 1, COL_MASA_AKTIF).setValue(expiryIsoStr);
      sheet.getRange(i + 1, COL_ACC_DATE).setValue(accDateStr);

      const waNumber = data[i][COL_WA - 1].toString();
      const username = data[i][COL_USERNAME - 1].toString();
      const email = data[i][COL_EMAIL - 1].toString().trim();

      // Kirim Notifikasi WA
      const waMsg = `✅ *Akun EduDigital Aktif!* ✅\n\nHalo *${username}*,\n\nSelamat! Akun Anda telah *Disetujui (ACC)* oleh Admin.\nMasa aktif akun Anda telah disetel selama *30 hari* kedepan.\n\n📅 Tanggal Disetujui: ${accDateStr}\n⏳ Berlaku Hingga: ${expiryDateStr}\n\nSilakan login ke aplikasi untuk mengakses modul.\n\nTerima Kasih!`;
      sendWhatsApp(waNumber, waMsg);

      // Kirim Notifikasi Email
      const emailSubject = "[EduDigital] Akun Anda Telah Aktif!";
      const emailBody = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px;">🎉 Selamat, Akun Anda Telah Aktif!</h2>
          <p>Halo <strong>${username}</strong>,</p>
          <p>Kami menginformasikan bahwa pendaftaran akun Anda di EduDigital telah <strong>disetujui (ACC)</strong> oleh Administrator.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
            <tr style="background-color: #f9fafb;">
              <td style="padding: 10px; font-weight: bold; border: 1px solid #e5e7eb;">Username</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">${username}</td>
            </tr>
            <tr>
              <td style="padding: 10px; font-weight: bold; border: 1px solid #e5e7eb;">Tanggal Disetujui</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">${accDateStr}</td>
            </tr>
            <tr style="background-color: #f9fafb;">
              <td style="padding: 10px; font-weight: bold; border: 1px solid #e5e7eb;">Masa Aktif</td>
              <td style="padding: 10px; color: #059669; font-weight: bold; border: 1px solid #e5e7eb;">30 Hari (s.d. ${expiryDateStr})</td>
            </tr>
          </table>
          <p>Silakan masuk ke platform menggunakan kredensial yang telah Anda daftarkan.</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 11px; color: #6b7280; text-align: center;">Email ini dikirim otomatis oleh EduDigital System via Google Apps Script.</p>
        </div>
      `;
      sendEmailNotification(email, emailSubject, emailBody);

      return sendResponse({ status: "success", message: "User di-ACC." });
    }
  }
  return sendResponse({ status: "error", message: "User tidak ditemukan." });
}

// FUNGSI 7: Perpanjang / Set Expiry Manual + Notif WA & Email
function handleSetExpiry(targetUser, days) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][COL_USERNAME - 1].toString().toLowerCase() === targetUser.toLowerCase()) {
      let expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + parseInt(days));

      const expiryIsoStr = expiryDate.toISOString();
      const expiryDateStr = formatDate(expiryDate);

      sheet.getRange(i + 1, COL_MASA_AKTIF).setValue(expiryIsoStr);
      sheet.getRange(i + 1, COL_STATUS_ACC).setValue("Aktif");

      const waNumber = data[i][COL_WA - 1].toString();
      const username = data[i][COL_USERNAME - 1].toString();
      const email = data[i][COL_EMAIL - 1].toString().trim();

      // Kirim Notifikasi WA
      const waMsg = `🔄 *Akun EduDigital Diperpanjang* 🔄\n\nHalo *${username}*,\n\nMasa aktif akun Anda telah diperpanjang sebanyak *${days} hari* oleh Admin.\n\n⏳ Berlaku Hingga: ${expiryDateStr}\n\nTerima kasih atas partisipasi Anda!`;
      sendWhatsApp(waNumber, waMsg);

      // Kirim Notifikasi Email
      const emailSubject = "[EduDigital] Akun Anda Telah Diperpanjang";
      const emailBody = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #7c3aed; border-bottom: 2px solid #7c3aed; padding-bottom: 10px;">🔄 Perpanjangan Akses Akun</h2>
          <p>Halo <strong>${username}</strong>,</p>
          <p>Akses akun EduDigital Anda telah berhasil diperpanjang oleh Administrator.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
            <tr style="background-color: #f9fafb;">
              <td style="padding: 10px; font-weight: bold; border: 1px solid #e5e7eb;">Jumlah Perpanjangan</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">${days} Hari</td>
            </tr>
            <tr>
              <td style="padding: 10px; font-weight: bold; border: 1px solid #e5e7eb;">Berlaku Sampai</td>
              <td style="padding: 10px; color: #059669; font-weight: bold; border: 1px solid #e5e7eb;">${expiryDateStr}</td>
            </tr>
          </table>
          <p>Silakan akses kembali platform untuk melanjutkan pembelajaran.</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 11px; color: #6b7280; text-align: center;">EduDigital System - Otomatisasi Google Apps Script</p>
        </div>
      `;
      sendEmailNotification(email, emailSubject, emailBody);

      return sendResponse({ status: "success", message: "Masa aktif diperbarui." });
    }
  }
  return sendResponse({ status: "error", message: "User tidak ditemukan." });
}

// FUNGSI 8: Nonaktifkan / Aktifkan Akun (Toggle Status) + Notif WA & Email
function handleToggleStatus(targetUser, targetStatus) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][COL_USERNAME - 1].toString().toLowerCase() === targetUser.toLowerCase()) {
      sheet.getRange(i + 1, COL_STATUS_ACC).setValue(targetStatus);

      const waNumber = data[i][COL_WA - 1].toString();
      const username = data[i][COL_USERNAME - 1].toString();
      const email = data[i][COL_EMAIL - 1].toString().trim();
      let waMsg = "";
      let emailSubject = "";
      let emailBody = "";

      if (targetStatus === "Nonaktif") {
        sheet.getRange(i + 1, COL_LAST_ACTIVE).setValue("-");

        // WA Msg
        waMsg = `🔒 *Akun EduDigital Dinonaktifkan* 🔒\n\nHalo *${username}*,\n\nAkun Anda telah *Dinonaktifkan* sementara waktu oleh Admin.\nAnda tidak dapat melakukan login ke dalam aplikasi untuk sementara.\n\nHubungi Admin untuk informasi lebih lanjut.`;

        // Email Msg
        emailSubject = "[EduDigital] Akun Anda Dinonaktifkan Sementara";
        emailBody = `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
            <h2 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px;">🔒 Penangguhan Akun (Dinonaktifkan)</h2>
            <p>Halo <strong>${username}</strong>,</p>
            <p>Kami memberitahukan bahwa akun Anda telah <strong>dinonaktifkan sementara</strong> oleh Administrator.</p>
            <p>Selama penangguhan ini, Anda tidak dapat masuk (login) ke platform EduDigital.</p>
            <p>Apabila Anda merasa ini merupakan kesalahan atau membutuhkan bantuan lebih lanjut, silakan hubungi Administrator.</p>
            <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
            <p style="font-size: 11px; color: #6b7280; text-align: center;">EduDigital System - Otomatisasi Google Apps Script</p>
          </div>
        `;
      } else {
        // WA Msg
        waMsg = `🔓 *Akun EduDigital Diaktifkan* 🔓\n\nHalo *${username}*,\n\nSelamat! Akun Anda telah *Diaktifkan Kembali* oleh Admin.\nAnda sudah dapat melakukan login ke dalam aplikasi seperti biasa.\n\nTerima Kasih!`;

        // Email Msg
        emailSubject = "[EduDigital] Akun Anda Telah Diaktifkan Kembali";
        emailBody = `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
            <h2 style="color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 10px;">🔓 Akun Diaktifkan Kembali</h2>
            <p>Halo <strong>${username}</strong>,</p>
            <p>Kabar baik! Akses login untuk akun EduDigital Anda telah <strong>diaktifkan kembali</strong> oleh Administrator.</p>
            <p>Anda saat ini sudah dapat melakukan login seperti biasa ke platform kami.</p>
            <hr style="border: 0; border-top: 1px solid #6b7280; margin: 20px 0;" />
            <p style="font-size: 11px; color: #6b7280; text-align: center;">EduDigital System - Otomatisasi Google Apps Script</p>
          </div>
        `;
      }

      sendWhatsApp(waNumber, waMsg);
      sendEmailNotification(email, emailSubject, emailBody);

      return sendResponse({ status: "success", message: "Status akun diperbarui." });
    }
  }
  return sendResponse({ status: "error", message: "User tidak ditemukan." });
}

// FUNGSI 9: Hapus User Permanen dari Spreadsheet
function handleDeleteUser(targetUser) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][COL_USERNAME - 1].toString().toLowerCase() === targetUser.toLowerCase()) {
      const waNumber = data[i][COL_WA - 1].toString();
      const username = data[i][COL_USERNAME - 1].toString();
      const email = data[i][COL_EMAIL - 1].toString().trim();

      sheet.deleteRow(i + 1);

      // Kirim Notifikasi WA
      const waMsg = `🗑️ *Akun EduDigital Dihapus* 🗑️\n\nHalo *${username}*,\n\nAkun Anda telah *Dihapus secara Permanen* dari sistem database oleh Admin.\n\nJika ingin mengakses modul kembali, Anda dipersilakan melakukan registrasi ulang baru.\n\nTerima Kasih.`;
      sendWhatsApp(waNumber, waMsg);

      // Kirim Notifikasi Email
      const emailSubject = "[EduDigital] Akun Anda Dihapus Permanen";
      const emailBody = `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #ef4444; border-bottom: 2px solid #ef4444; padding-bottom: 10px;">🗑️ Akun Dihapus Permanen</h2>
          <p>Halo <strong>${username}</strong>,</p>
          <p>Kami memberitahukan bahwa akun Anda telah <strong>hapus secara permanen</strong> dari basis data platform EduDigital oleh Administrator.</p>
          <p>Jika Anda memerlukan akses ke modul di masa mendatang, silakan lakukan registrasi ulang dari awal.</p>
          <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="font-size: 11px; color: #6b7280; text-align: center;">EduDigital System - Otomatisasi Google Apps Script</p>
        </div>
      `;
      sendEmailNotification(email, emailSubject, emailBody);

      return sendResponse({ status: "success", message: "User berhasil dihapus." });
    }
  }
  return sendResponse({ status: "error", message: "User tidak ditemukan." });
}

// FUNGSI 10: Simpan Gemini API Key Rahasia ke Kolom K
function handleSaveApiKey(targetUser, apiKey) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][COL_USERNAME - 1].toString().toLowerCase() === targetUser.toLowerCase()) {
      sheet.getRange(i + 1, COL_GEMINI_API_KEY).setValue(apiKey); // Tulis ke Kolom K (11)
      return sendResponse({ status: "success", message: "API Key berhasil disimpan." });
    }
  }
  return sendResponse({ status: "error", message: "User tidak ditemukan." });
}

// FUNGSI 11: Generate Key Generator Baru (Admin)
function handleGenerateKey(type, adminUser) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const keysSheet = ss.getSheetByName("GeneratorKeys");
  if (!keysSheet) return sendResponse({ status: "error", message: "Database key belum di-setup." });

  // Format Key: EDUDIGITAL-MA-XXXX-XXXX atau EDUDIGITAL-KM-XXXX-XXXX
  var codePrefix = type === "modul-ajar-api" ? "MA" : (type === "kelengkapan-modul-api" ? "KM" : "MK");
  var randomPart1 = Math.random().toString(36).substring(2, 6).toUpperCase();
  var randomPart2 = Math.random().toString(36).substring(2, 6).toUpperCase();
  var generatedKey = "EDUDIGITAL-" + codePrefix + "-" + randomPart1 + "-" + randomPart2;

  var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");

  // Kolom: key, type, status, used_by, created_date, used_date
  keysSheet.appendRow([
    generatedKey,
    type,
    "Aktif",
    "-",
    todayStr,
    "-"
  ]);

  return sendResponse({ status: "success", key: generatedKey });
}

// FUNGSI 12: Validasi dan Penggunaan Key Generator (User)
function handleUseKey(key, username, type) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const keysSheet = ss.getSheetByName("GeneratorKeys");
  if (!keysSheet) return sendResponse({ status: "error", message: "Database key belum di-setup." });

  var keysData = keysSheet.getDataRange().getValues();

  for (var i = 1; i < keysData.length; i++) {
    if (keysData[i][0].toString() === key) {
      var keyType = keysData[i][1].toString();
      var status = keysData[i][2].toString();
      var createdDateStr = keysData[i][4];

      if (status !== "Aktif") {
        return sendResponse({ status: "error", message: "Key Generator sudah digunakan oleh pengguna lain!" });
      }

      // Cek apakah user ini sudah menggunakan key lain untuk tipe modul yang sama dan belum expired
      for (var j = 1; j < keysData.length; j++) {
        if (keysData[j][0].toString() === key) continue;
        if (keysData[j][1].toString() === type &&
          keysData[j][2].toString() === "Digunakan" &&
          keysData[j][3].toString().toLowerCase() === username.toLowerCase()) {

          var otherCreatedDateStr = keysData[j][4];
          if (otherCreatedDateStr && otherCreatedDateStr !== "-") {
            try {
              var oParts = otherCreatedDateStr.toString().split(" ");
              var oDateParts = oParts[0].split("/");
              var oDay = parseInt(oDateParts[0], 10);
              var oMonth = parseInt(oDateParts[1], 10) - 1;
              var oYear = parseInt(oDateParts[2], 10);

              var oHour = 0, oMin = 0, oSec = 0;
              if (oParts.length > 1) {
                var oTimeParts = oParts[1].split(":");
                oHour = parseInt(oTimeParts[0], 10);
                oMin = parseInt(oTimeParts[1], 10);
                oSec = parseInt(oTimeParts[2], 10);
              }

              var oCreatedDate = new Date(oYear, oMonth, oDay, oHour, oMin, oSec);
              var oExpiryTime = oCreatedDate.getTime() + (30 * 24 * 60 * 60 * 1000);
              if (new Date().getTime() <= oExpiryTime) {
                return sendResponse({ status: "error", message: "Anda sudah memiliki modul tipe ini yang aktif!" });
              }
            } catch (err) {
              return sendResponse({ status: "error", message: "Anda sudah memiliki modul tipe ini yang aktif!" });
            }
          }
        }
      }

      // Cek apakah key sudah kedaluwarsa (lebih dari 30 hari sejak dibuat)
      if (createdDateStr && createdDateStr !== "-") {
        try {
          var parts = createdDateStr.toString().split(" ");
          var dateParts = parts[0].split("/");
          var day = parseInt(dateParts[0], 10);
          var month = parseInt(dateParts[1], 10) - 1;
          var year = parseInt(dateParts[2], 10);

          var hour = 0, min = 0, sec = 0;
          if (parts.length > 1) {
            var timeParts = parts[1].split(":");
            hour = parseInt(timeParts[0], 10);
            min = parseInt(timeParts[1], 10);
            sec = parseInt(timeParts[2], 10);
          }

          var createdDate = new Date(year, month, day, hour, min, sec);
          var expiryTime = createdDate.getTime() + (30 * 24 * 60 * 60 * 1000); // 30 hari
          if (new Date().getTime() > expiryTime) {
            return sendResponse({ status: "error", message: "Key Generator sudah kedaluwarsa (melebihi batas 30 hari)!" });
          }
        } catch (err) {
          // Abaikan jika gagal parsing tanggal
        }
      }

      if (keyType !== type) {
        return sendResponse({ status: "error", message: "Tipe Key Generator tidak cocok dengan modul ini!" });
      }

      var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");

      // Update key: status, used_by, used_date
      keysSheet.getRange(i + 1, 3).setValue("Digunakan");
      keysSheet.getRange(i + 1, 4).setValue(username);
      keysSheet.getRange(i + 1, 6).setValue(todayStr);

      return sendResponse({ status: "success" });
    }
  }

  return sendResponse({ status: "error", message: "Key Generator tidak terdaftar!" });
}

// FUNGSI 13: Ambil Daftar Key Generator (Admin)
function handleGetKeys(adminUser) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const keysSheet = ss.getSheetByName("GeneratorKeys");
  if (!keysSheet) return sendResponse({ status: "error", message: "Database key belum di-setup." });

  var data = keysSheet.getDataRange().getValues();
  var keysList = [];

  for (var i = 1; i < data.length; i++) {
    keysList.push({
      key: data[i][0],
      type: data[i][1],
      status: data[i][2],
      used_by: data[i][3],
      created_date: data[i][4],
      used_date: data[i][5]
    });
  }

  // Balik urutan agar key terbaru berada di atas
  keysList.reverse();

  return sendResponse({ status: "success", data: keysList });
}

// FUNGSI 14: Hapus Key Generator (Admin)
function handleDeleteKey(key, adminUser) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const keysSheet = ss.getSheetByName("GeneratorKeys");
  if (!keysSheet) return sendResponse({ status: "error", message: "Database key belum di-setup." });

  var data = keysSheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][0].toString() === key) {
      keysSheet.deleteRow(i + 1);
      return sendResponse({ status: "success" });
    }
  }
  return sendResponse({ status: "error", message: "Key tidak ditemukan." });
}

// FUNGSI 15: Aktifkan / Reaktivasi Kembali Key Generator (Admin)
function handleReactivateKey(key, adminUser) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const keysSheet = ss.getSheetByName("GeneratorKeys");
  if (!keysSheet) return sendResponse({ status: "error", message: "Database key belum di-setup." });

  var data = keysSheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][0].toString() === key) {
      var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");

      // Update key: status = "Aktif", used_by = "-", created_date = todayStr, used_date = "-"
      keysSheet.getRange(i + 1, 3).setValue("Aktif");
      keysSheet.getRange(i + 1, 4).setValue("-");
      keysSheet.getRange(i + 1, 5).setValue(todayStr);
      keysSheet.getRange(i + 1, 6).setValue("-");

      return sendResponse({ status: "success", message: "Key berhasil diaktifkan kembali!" });
    }
  }
  return sendResponse({ status: "error", message: "Key tidak ditemukan." });
}

// =========================================================================
// CRON JOB AUTOMATION: CEK EXPIRED HARIAN & KIRIM NOTIFIKASI WA & EMAIL
// =========================================================================
function checkAndNotifyExpiredUsers() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 1; i < data.length; i++) {
    const role = data[i][COL_ROLE - 1].toString();
    const statusAcc = data[i][COL_STATUS_ACC - 1].toString();
    const expiryStr = data[i][COL_MASA_AKTIF - 1].toString();
    const email = data[i][COL_EMAIL - 1].toString().trim();
    const username = data[i][COL_USERNAME - 1].toString();

    if (role === "Admin" || statusAcc !== "Aktif" || expiryStr === "-" || expiryStr === "Unlimited" || !expiryStr) {
      continue;
    }

    const expiryDate = new Date(expiryStr);
    expiryDate.setHours(0, 0, 0, 0);

    if (expiryDate.getTime() <= today.getTime()) {
      const waNumber = data[i][COL_WA - 1].toString();

      // 1. Ubah status menjadi Expired
      sheet.getRange(i + 1, COL_STATUS_ACC).setValue("Expired");

      // 2. Kirim Notifikasi WA
      const waMsg = `⚠️ *Masa Aktif Habis!* ⚠️\n\nHalo *${username}*,\n\nMasa aktif akun EduDigital Anda telah kedaluwarsa (0 hari).\n\nSesuai kebijakan sistem, akun Anda telah dinonaktifkan. Silakan lakukan *Registrasi Ulang* menggunakan username yang sama untuk mengajukan perpanjangan akses.\n\nTerima Kasih.`;
      sendWhatsApp(waNumber, waMsg);

      // 3. Kirim Notifikasi Email
      sendExpiryEmail(email, username);

      Logger.log(`User ${username} telah expired, dikirimi WA & Email.`);
    }
  }
}

// =========================================================================
// API GMAILAPP GATEWAY METHOD (GRATIS DARI GOOGLE - LEBIH STABIL)
// =========================================================================
function sendEmailNotification(toEmail, subject, bodyHtml) {
  if (!toEmail || toEmail.indexOf("@") === -1) {
    Logger.log("Email tidak valid atau kosong: '" + toEmail + "'");
    return;
  }

  try {
    GmailApp.sendEmail(toEmail, subject, "", {
      htmlBody: bodyHtml
    });
    Logger.log("Email berhasil dikirim ke " + toEmail + " menggunakan GmailApp");
  } catch (error) {
    Logger.log("Gagal mengirim email ke " + toEmail + " via GmailApp: " + error.toString());
  }
}

// Fungsi pembantu khusus notifikasi Expired lewat Email
function sendExpiryEmail(toEmail, username) {
  const subject = "[EduDigital] Masa Aktif Akun Anda Telah Habis";
  const bodyHtml = `
    <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #e11d48; border-bottom: 2px solid #e11d48; padding-bottom: 10px;">⚠️ Masa Aktif Akun Telah Habis</h2>
      <p>Halo <strong>${username}</strong>,</p>
      <p>Kami memberitahukan bahwa masa aktif akun EduDigital Anda telah <strong>kedaluwarsa (0 hari)</strong>.</p>
      <p>Sesuai dengan ketentuan yang berlaku, akses Anda ke platform pembelajaran saat ini telah ditangguhkan sementara waktu.</p>
      <p>Untuk mengaktifkan kembali akses Anda, silakan lakukan <strong>Registrasi Ulang</strong> di platform web dengan menggunakan username Anda yang sama.</p>
      <p>Setelah melakukan registrasi ulang, silakan menunggu persetujuan (ACC) baru dari Administrator.</p>
      <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
      <p style="font-size: 11px; color: #6b7280; text-align: center;">EduDigital System - Otomatisasi Google Apps Script</p>
    </div>
  `;
  sendEmailNotification(toEmail, subject, bodyHtml);
}

// ==========================================
// FUNGSI UJI COBA MANDIRI (DEBUGGING ERROR)
// ==========================================
function testEmail() {
  const testEmailAddress = "MASUKKAN_EMAIL_ANDA_DISINI"; // Ganti dengan alamat email Anda sendiri
  Logger.log("Memulai uji coba pengiriman email ke: " + testEmailAddress);
  sendEmailNotification(testEmailAddress, "[EduDigital] Tes Pengiriman Email", "<h1>Tes Berhasil!</h1><p>Jika Anda membaca email ini, sistem email Google Apps Script Anda telah berfungsi 100%.</p>");
}

// =========================================================================
// API FOONTE GATEWAY METHOD
// =========================================================================
function sendWhatsApp(target, message) {
  const url = "https://api.fonnte.com/send";
  const payload = {
    target: target,
    message: message,
    countryCode: "62"
  };

  const options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "Authorization": FOONTE_TOKEN
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(url, options);
    const responseText = response.getContentText();
    Logger.log("Foonte Response: " + responseText);
    return responseText;
  } catch (error) {
    Logger.log("Foonte Error: " + error.toString());
    return null;
  }
}

// =========================================================================
// FORMAT FORMAT TANGGAL dd/mm/yyyy
// =========================================================================
function formatDate(date) {
  const d = new Date(date);
  let day = "" + d.getDate();
  let month = "" + (d.getMonth() + 1);
  const year = d.getFullYear();

  if (day.length < 2) day = "0" + day;
  if (month.length < 2) month = "0" + month;

  return [day, month, year].join("/");
}

function sendResponse(responseObject) {
  return ContentService.createTextOutput(JSON.stringify(responseObject))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  return ContentService.createTextOutput("EduDigital Backend System V2.3 Active.");
}
