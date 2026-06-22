// KONFIGURASI APLIKASI
const GAS_URL = "https://script.google.com/macros/s/AKfycbyZ9dsRknX338hnFwq-B-ZDDiBvbqgit796RHOSBqTxspX9NYoMFHw5my6wehEwSQgcJQ/exec";

// Dekripsi URL Obfuscated (Anti Ctrl+U / View Source)
function decrypt(str) {
    return str.split('').map(c => String.fromCharCode(c.charCodeAt(0) - 3)).join('');
}

// State Variabel (Hanya hidup dalam 1 Tab yang aktif)
let activeSession = null;

// Inisialisasi Aplikasi
window.onload = function() {
    // Mencegah klik kanan (Anti Plagiat)
    document.addEventListener('contextmenu', event => event.preventDefault());
    
    // Mencegah copy paste (Anti Plagiat)
    document.addEventListener('copy', event => {
        // Izinkan copy jika user adalah Admin (untuk fitur Key Generator)
        if (activeSession && activeSession.role === 'Admin') {
            return; 
        }
        event.preventDefault();
        alert("🔒 Sistem Proteksi: Dilarang menyalin (copy) konten dari aplikasi ini!");
    });

    // Mencegah potong (cut)
    document.addEventListener('cut', event => {
        event.preventDefault();
    });

    // Mencegah dragstart (seret elemen)
    document.addEventListener('dragstart', event => {
        event.preventDefault();
    });

    // Mencegah tombol F12, Ctrl+U (View Source), Ctrl+S (Save), Ctrl+P (Print), Ctrl+C (Copy)
    document.addEventListener('keydown', event => {
        if (event.ctrlKey && (event.key === 'c' || event.key === 'C' || event.key === 'u' || event.key === 'U' || event.key === 's' || event.key === 'S' || event.key === 'p' || event.key === 'P')) {
            event.preventDefault();
            return false;
        }
        if (event.key === 'F12') {
            event.preventDefault();
            return false;
        }
    });

    // CEK STATUS SESI DARI SESSION STORAGE
    // Ini membuat login bertahan jika user menekan tombol "Back" di browser
    const savedSession = sessionStorage.getItem('eduDigitalSession');
    if(savedSession) {
        activeSession = JSON.parse(savedSession);
        
        // Langsung arahkan sesuai Role tanpa harus login ulang
        if(activeSession.role === 'Admin') {
            switchView('view-admin-dashboard');
            loadAdminData();
        } else {
            const welcomeTextEl = document.getElementById('welcome-text');
            const dashGreetingEl = document.getElementById('dash-greeting');
            if (welcomeTextEl) welcomeTextEl.innerText = `Halo, ${activeSession.username}`;
            if (dashGreetingEl) dashGreetingEl.innerText = `Selamat Datang, ${activeSession.username}!`;
            switchView('view-dashboard');
        }
    } else {
        // Jika tidak ada sesi (atau buka di tab baru), paksa login
        switchView('view-login');
    }
};

// Fungsi toggle melihat/menyembunyikan password menggunakan icon mata
function togglePassField(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    const eyeOpen = btnEl.querySelector('.eye-open');
    const eyeClosed = btnEl.querySelector('.eye-closed');
    
    if (input.type === 'password') {
        input.type = 'text';
        if (eyeOpen) eyeOpen.classList.add('hidden');
        if (eyeClosed) eyeClosed.classList.remove('hidden');
    } else {
        input.type = 'password';
        if (eyeOpen) eyeOpen.classList.remove('hidden');
        if (eyeClosed) eyeClosed.classList.add('hidden');
    }
}

// Fungsi berpindah halaman
function switchView(viewId) {
    const views = ['view-login', 'view-register', 'view-dashboard', 'view-content', 'view-admin-dashboard'];
    views.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('hidden');
        }
    });

    const appEl = document.getElementById('edudigital-app');

    // Reset layout content-body jika navigasi keluar dari view-content
    if (viewId !== 'view-content') {
        const bodyEl = document.getElementById('content-body');
        if (bodyEl) {
            bodyEl.className = "max-w-4xl mx-auto p-8";
        }
        if (appEl) {
            appEl.style.overflowY = "auto";
        }
    } else {
        // Nonaktifkan scroll pada edudigital-app agar iframe bisa menggunakan tinggi penuh dengan bersih
        if (appEl) {
            appEl.style.overflowY = "hidden";
        }
    }

    const targetEl = document.getElementById(viewId);
    if (targetEl) {
        targetEl.classList.remove('hidden');
    }
    window.scrollTo(0,0);
}

// ==========================================
// PROSES REGISTRASI (SIMULASI ACC ADMIN)
// ==========================================
async function handleRegister(e) {
    e.preventDefault();
    const user = document.getElementById('reg-user').value;
    const pass1 = document.getElementById('reg-pass1').value;
    const pass2 = document.getElementById('reg-pass2').value;
    const email = document.getElementById('reg-email').value;
    const wa = document.getElementById('reg-wa').value;

    // Validasi Double Password
    if(pass1 !== pass2) {
        alert("❌ Error: Password tidak cocok! Silakan ketik ulang password dengan benar pada kolom kedua.");
        document.getElementById('reg-pass2').focus();
        return;
    }

    const btn = document.getElementById('btn-register');
    const originalText = btn.innerHTML;
    btn.innerHTML = "Memproses Validasi Sistem...";
    btn.disabled = true;

    // Eksekusi Backend GAS Nyata
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'register',
                username: user, password: pass1, email: email, wa: wa
            })
        });
        const resData = await response.json();
        
        if(resData.status === 'success') {
            // Memunculkan pesan sesuai instruksi
            alert(`✅ REGISTRASI BERHASIL!\n\nAkun dengan username "${user}" sedang MENUNGGU PERSETUJUAN (ACC) Admin.\nJika sudah di-ACC, detail login akan dikirimkan ke:\n📧 Email: ${email}\n📱 WhatsApp: ${wa}`);
            document.getElementById('form-register').reset();
            switchView('view-login');
        } else {
            alert("❌ Pendaftaran Gagal: " + resData.message);
        }
    } catch(error) {
        alert("❌ Koneksi ke server gagal. Pastikan URL GAS sudah benar.");
    }
    btn.innerHTML = originalText;
    btn.disabled = false;
}

// ==========================================
// PROSES LOGIN
// ==========================================
async function handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('login-user').value;
    const pass = document.getElementById('login-pass').value;
    const btn = document.getElementById('btn-login');
    
    btn.innerHTML = "Memeriksa Kredensial...";
    btn.disabled = true;

    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'login', username: user, password: pass })
        });
        const resData = await response.json();
        
        if(resData.status === 'success') {
            doLoginSuccess(user, resData.role, resData.unlockedModules || []);
        } else if(resData.status === 'expired') {
            alert("⚠️ MASA AKTIF HABIS!\n\nMasa aktif akun Anda telah kedaluwarsa. Silakan lakukan registrasi ulang atau hubungi Admin untuk perpanjangan masa aktif.");
            document.getElementById('form-login').reset();
        } else {
            alert("❌ " + resData.message);
        }
    } catch(error) {
        alert("❌ Koneksi ke server gagal.");
    }
    btn.innerHTML = "Masuk / Login";
    btn.disabled = false;
}

function doLoginSuccess(username, displayName, unlockedModules) {
    // Set session aktif. Melindungi dari pencurian URL
    activeSession = { username: username, isLoggedIn: true, role: displayName, unlockedModules: unlockedModules || [] };
    
    // SIMPAN KE SESSION STORAGE (Hanya bertahan di tab ini)
    sessionStorage.setItem('eduDigitalSession', JSON.stringify(activeSession));

    document.getElementById('form-login').reset();

    // Cek apabila yang login adalah Admin, arahkan ke Admin Panel
    if (displayName === 'Admin') {
        switchView('view-admin-dashboard');
        loadAdminData(); // Fetch data dari server
    } else {
        const welcomeTextEl = document.getElementById('welcome-text');
        const dashGreetingEl = document.getElementById('dash-greeting');
        if (welcomeTextEl) welcomeTextEl.innerText = `Halo, ${username}`;
        if (dashGreetingEl) dashGreetingEl.innerText = `Selamat Datang, ${username}!`;
        switchView('view-dashboard');
    }
}

function handleLogout() {
    activeSession = null;
    sessionStorage.removeItem('eduDigitalSession'); // Hapus sesi saat logout
    switchView('view-login');
}

// ==========================================
// KONTEN MODUL (PROTECTED)
// ==========================================
function openModule(type) {
    // Pengecekan keamanan ganda: Jika ada yang bypass CSS, JS tetap menolak
    if(!activeSession || !activeSession.isLoggedIn) {
        alert("Akses Ditolak. Anda harus login!");
        switchView('view-login');
        return;
    }

    if(type === 'modul-ajar') {
        logFeatureUsage('modul-ajar');
        loadProtectedIframe('kwwsv=22xeltxlwrxv0pdu}lsdq0397d3i1qhwoli|1dss2', 'Generator Modul Ajar AI Konfigurasi');
    } else if(type === 'kelengkapan-modul') {
        logFeatureUsage('kelengkapan-modul');
        loadProtectedIframe('kwwsv=22jxlohohvv0wxoxped06895;h1qhwoli|1dss2', 'Kelengkapan Modul');
    } else if(type === 'modul-ajar-api') {
        if (activeSession.unlockedModules && activeSession.unlockedModules.includes('modul-ajar-api')) {
            logFeatureUsage('modul-ajar-api');
            loadProtectedIframe('kwwsv=22prgxodmdu51jlwkxe1lr2lqgh{1kwpo', 'Generator Modul Ajar AI Konfigurasi (Gemini & Mistral API KEY)');
        } else {
            openKeyPromptModal('modul-ajar-api');
        }
    } else if(type === 'kelengkapan-modul-api') {
        if (activeSession.unlockedModules && activeSession.unlockedModules.includes('kelengkapan-modul-api')) {
            logFeatureUsage('kelengkapan-modul-api');
            loadProtectedIframe('kwwsv=22edkdqdmdu51jlwkxe1lr2lqgh{1kwpo', 'Kelengkapan Modul (Gemini & Mistral API KEY)');
        } else {
            openKeyPromptModal('kelengkapan-modul-api');
        }
    } else if(type === 'modul-kokulikuler') {
        if (activeSession.unlockedModules && activeSession.unlockedModules.includes('modul-kokulikuler')) {
            logFeatureUsage('modul-kokulikuler');
            loadProtectedIframe('kwwsv=22prgxonrnxolnxohu1jlwkxe1lr2lqgh{1kwpo', 'Modul Kokulikuler');
        } else {
            openKeyPromptModal('modul-kokulikuler');
        }
    }
}

// ==========================================
// AKTIVASI KEY GENERATOR (USER)
// ==========================================
function openKeyPromptModal(type) {
    const modal = document.getElementById('modal-key-prompt');
    const typeInput = document.getElementById('activation-module-type');
    const keyInput = document.getElementById('input-activation-key');
    
    if (typeInput) typeInput.value = type;
    if (keyInput) keyInput.value = '';
    if (modal) modal.classList.remove('hidden');
}

function closeKeyPromptModal() {
    const modal = document.getElementById('modal-key-prompt');
    if (modal) modal.classList.add('hidden');
}

async function submitActivationKey() {
    const keyInput = document.getElementById('input-activation-key');
    const typeInput = document.getElementById('activation-module-type');
    const btn = document.getElementById('btn-submit-activation');
    
    if (!keyInput || !typeInput || !btn) return;
    
    const key = keyInput.value.trim();
    const type = typeInput.value;
    
    if (!key) {
        alert("Silakan masukkan Key Generator terlebih dahulu!");
        keyInput.focus();
        return;
    }
    
    btn.innerHTML = "Memverifikasi...";
    btn.disabled = true;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'use_key',
                key: key,
                username: activeSession.username,
                type: type
            })
        });
        const resData = await response.json();
        
        if (resData.status === 'success') {
            alert("✅ Aktivasi Berhasil! Modul telah terbuka.");
            
            // Tambahkan ke session storage
            if (!activeSession.unlockedModules) activeSession.unlockedModules = [];
            if (!activeSession.unlockedModules.includes(type)) {
                activeSession.unlockedModules.push(type);
            }
            sessionStorage.setItem('eduDigitalSession', JSON.stringify(activeSession));
            
            closeKeyPromptModal();
            openModule(type); // Buka modul
        } else {
            alert("❌ Aktivasi Gagal: " + resData.message);
        }
    } catch (e) {
        alert("❌ Koneksi gagal saat memverifikasi key.");
    }
    
    btn.innerHTML = "Aktivasi Modul";
    btn.disabled = false;
}

// Fungsi Modal Alert Kustom
function openCustomAlert() {
    const alertModal = document.getElementById('custom-alert-modal');
    if (alertModal) alertModal.classList.remove('hidden');
}

function closeCustomAlert() {
    const alertModal = document.getElementById('custom-alert-modal');
    if (alertModal) alertModal.classList.add('hidden');
}

// Fungsi memuat Iframe Terproteksi dengan Deteksi Otomatis X-Frame-Options
function loadProtectedIframe(encodedUrl, title) {
    const url = decrypt(encodedUrl);
    const titleEl = document.getElementById('content-title');
    const bodyEl = document.getElementById('content-body');
    
    if (titleEl) titleEl.innerText = title;
    
    if (url.includes('blogspot.com') || url.includes('netlify.app') || url.includes('github.io')) {
        // Untuk Blogspot dan Netlify, muat langsung di Iframe karena tidak diblokir oleh X-Frame-Options
        if (bodyEl) {
            bodyEl.className = "w-full h-full flex-1 flex flex-col relative overflow-hidden select-none";
            bodyEl.innerHTML = `
                <div class="relative w-full h-full flex-1 overflow-hidden select-none" style="-webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; user-select: none;">
                    <iframe src="${url}" class="absolute inset-0 w-full h-full border-0" id="protected-frame"></iframe>
                </div>
            `;
            
            // Proteksi klik kanan, copy, drag, select inside iframe (jika same-origin)
            const iframe = document.getElementById('protected-frame');
            if (iframe) {
                iframe.onload = function() {
                    try {
                        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                        
                        // Disable context menu
                        iframeDoc.addEventListener('contextmenu', e => {
                            e.preventDefault();
                            return false;
                        });
                        
                        // Disable copy
                        iframeDoc.addEventListener('copy', e => {
                            e.preventDefault();
                            alert("🔒 Sistem Proteksi: Dilarang menyalin (copy) konten atau URL dari aplikasi ini!");
                            return false;
                        });

                        // Disable cut
                        iframeDoc.addEventListener('cut', e => {
                            e.preventDefault();
                            return false;
                        });

                        // Disable dragstart
                        iframeDoc.addEventListener('dragstart', e => {
                            e.preventDefault();
                            return false;
                        });

                        // Disable selectstart
                        iframeDoc.addEventListener('selectstart', e => {
                            e.preventDefault();
                            return false;
                        });
                        
                        // Disable developer shortcuts (F12, Ctrl+U, Ctrl+S, Ctrl+P, Ctrl+C, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C)
                        iframeDoc.addEventListener('keydown', e => {
                            if (e.ctrlKey && (e.key === 'c' || e.key === 'C' || e.key === 'u' || e.key === 'U' || e.key === 's' || e.key === 'S' || e.key === 'p' || e.key === 'P')) {
                                e.preventDefault();
                                return false;
                            }
                            if (e.ctrlKey && e.shiftKey && (e.key === 'i' || e.key === 'I' || e.key === 'j' || e.key === 'J' || e.key === 'c' || e.key === 'C')) {
                                e.preventDefault();
                                return false;
                            }
                            if (e.key === 'F12') {
                                e.preventDefault();
                                return false;
                            }
                        });
                    } catch (err) {
                        console.warn("Could not apply protections inside iframe (cross-origin limitation):", err);
                    }
                };
            }
        }
        switchView('view-content');
    } else {
        // Untuk Google Gemini (atau domain lain yang diblokir oleh X-Frame-Options)
        if (bodyEl) {
            bodyEl.className = "max-w-4xl mx-auto p-8";
            bodyEl.innerHTML = `
                <div class="bg-white rounded-xl shadow-md p-8 border border-gray-200 text-center select-none max-w-xl mx-auto mt-10">
                    <div class="bg-blue-100 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6 text-blue-600">
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    </div>
                    <h3 class="text-2xl font-bold text-gray-800 mb-2">Membuka Halaman Terproteksi</h3>
                    <p class="text-gray-600 mb-6">Sistem sedang membuka laman di tab baru untuk memproses otentikasi. Tautan asli disembunyikan untuk mencegah kebocoran data dan plagiarisme.</p>
                    <button onclick="window.open('${url}', '_blank')" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg shadow transition">
                        Buka Ulang di Tab Baru
                    </button>
                </div>
            `;
        }
        switchView('view-content');
        window.open(url, '_blank');
    }
}

// ==========================================
// FITUR LOGIC ADMIN DASHBOARD
// ==========================================
let adminUsersList = [];
let adminCurrentPage = 1;
let adminPageSize = 25;

let adminKeysList = [];
let adminKeysCurrentPage = 1;
let adminKeysPageSize = 25;

let adminLogsList = [];
let adminLogsCurrentPage = 1;
let adminLogsPageSize = 25;
let adminLastStatsData = null;

let myBarChart = null;
let myPieChart = null;

async function loadAdminData() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-gray-500">Memuat data dari server... Mohon tunggu sebentar.</td></tr>`;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'get_users', adminUser: activeSession.username })
        });
        const resData = await response.json();
        
        if(resData.status === 'success') {
            adminUsersList = resData.data || [];
            adminCurrentPage = 1;
            renderAdminTable(adminUsersList);
        } else {
            tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-red-500">Gagal memuat data: ${resData.message}</td></tr>`;
        }
    } catch(e) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-red-500">Koneksi ke server gagal. Pastikan jaringan stabil.</td></tr>`;
    }
}

// Fungsi utilitas untuk menghitung sisa masa aktif dalam hari
function calculateCountdown(expiryDateStr) {
    if (!expiryDateStr) return { text: '-', isExpired: true };

    let expiryDate;
    
    try {
        if (typeof expiryDateStr === 'string' && expiryDateStr.includes('/')) {
            const parts = expiryDateStr.split('/');
            if (parts.length === 3) {
                const day = parseInt(parts[0], 10);
                const month = parseInt(parts[1], 10) - 1;
                const year = parseInt(parts[2], 10);
                expiryDate = new Date(year, month, day);
            }
        }
        
        if (!expiryDate || isNaN(expiryDate.getTime())) {
            expiryDate = new Date(expiryDateStr);
        }
    } catch (e) {
        expiryDate = null;
    }

    if (!expiryDate || isNaN(expiryDate.getTime())) {
        return { text: expiryDateStr, isExpired: false };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expiryDate.setHours(0, 0, 0, 0);

    const diffTime = expiryDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
        return { text: `<span class="text-red-600 font-bold">Expired (0 Hari)</span>`, isExpired: true };
    } else {
        return { text: `<span class="text-green-600 font-bold">${diffDays} Hari Lagi</span>`, isExpired: false };
    }
}

function renderAdminTable(users) {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    let total = 0, pending = 0, aktif = 0, online = 0;

    // Sembunyikan akun Admin dari tabel pendaftar
    const pesertaList = users.filter(u => u.role !== 'Admin');

    pesertaList.forEach(user => {
        total++;
        if(user.status_acc === 'Pending') pending++;
        if(user.status_acc === 'Aktif') aktif++;
        if(user.is_online) online++;
    });

    // Paginasi rendering tabel
    const totalItems = pesertaList.length;
    const totalPages = Math.ceil(totalItems / adminPageSize) || 1;

    if (adminCurrentPage > totalPages) {
        adminCurrentPage = totalPages;
    }
    if (adminCurrentPage < 1) {
        adminCurrentPage = 1;
    }

    const startIndex = (adminCurrentPage - 1) * adminPageSize;
    const endIndex = Math.min(startIndex + adminPageSize, totalItems);
    const paginatedList = pesertaList.slice(startIndex, endIndex);

    paginatedList.forEach(user => {
        // Label Status ACC
        let accBadge = '';
        if(user.status_acc === 'Aktif') accBadge = '<span class="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold border border-green-200">Aktif</span>';
        else if(user.status_acc === 'Pending') accBadge = '<span class="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold border border-yellow-200">Pending</span>';
        else if(user.status_acc === 'Nonaktif') accBadge = '<span class="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-bold border border-gray-200">Nonaktif</span>';
        else accBadge = '<span class="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold border border-red-200">Expired</span>';

        // Label Online
        const onlineBadge = user.is_online
            ? '<span class="flex items-center gap-2 text-green-600 font-bold text-xs"><span class="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_5px_#22c55e]"></span> Online</span>'
            : '<span class="flex items-center gap-2 text-gray-400 text-xs"><span class="w-2 h-2 bg-gray-400 rounded-full"></span> Offline</span>';

        // Tombol Aksi Kustom (ACC, Nonaktifkan/Aktifkan, Perpanjang, Hapus)
        let actionBtns = '<div class="flex flex-wrap items-center justify-center gap-1">';
        if(user.status_acc === 'Pending') {
            actionBtns += `<button onclick="actionACC('${user.username}')" class="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs font-bold shadow transition">ACC</button>`;
        } else if(user.status_acc === 'Aktif') {
            actionBtns += `<button onclick="toggleStatus('${user.username}', 'Nonaktif')" class="bg-yellow-600 hover:bg-yellow-700 text-white px-2 py-1 rounded text-xs font-bold shadow transition">Nonaktifkan</button>`;
            actionBtns += `<button onclick="openExpiryModal('${user.username}')" class="bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded text-xs font-bold shadow transition">Masa Aktif</button>`;
        } else if(user.status_acc === 'Nonaktif') {
            actionBtns += `<button onclick="toggleStatus('${user.username}', 'Aktif')" class="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs font-bold shadow transition">Aktifkan</button>`;
        } else {
            // Expired
            actionBtns += `<button onclick="openExpiryModal('${user.username}')" class="bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded text-xs font-bold shadow transition">Perpanjang</button>`;
        }
        // Tombol Hapus selalu ada
        actionBtns += `<button onclick="deleteUser('${user.username}')" class="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded text-xs font-bold shadow transition">Hapus</button>`;
        actionBtns += '</div>';

        // Hitung masa aktif
        const countdown = calculateCountdown(user.expiry_date);
        const accDateDisplay = user.acc_date || '-';

        const tr = document.createElement('tr');
        tr.className = 'border-b hover:bg-blue-50 transition duration-150';
        tr.innerHTML = `
            <td class="p-4">
                <div class="font-bold text-gray-800 text-sm">${user.username}</div>
                <div class="text-xs text-gray-500 mt-1">📧 ${user.email} | 📱 ${user.wa}</div>
            </td>
            <td class="p-4 text-xs text-gray-600">${user.reg_date}</td>
            <td class="p-4 text-center">${accBadge}</td>
            <td class="p-4 text-xs text-gray-600">${accDateDisplay}</td>
            <td class="p-4 text-xs font-medium">${countdown.text}</td>
            <td class="p-4">${onlineBadge}</td>
            <td class="p-4 text-center">${actionBtns}</td>
        `;
        tbody.appendChild(tr);
    });

    if(totalItems === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-gray-500 italic">Belum ada pengguna terdaftar.</td></tr>`;
    }

    // Update Statistik Atas
    const statTotalEl = document.getElementById('stat-total');
    const statPendingEl = document.getElementById('stat-pending');
    const statAktifEl = document.getElementById('stat-aktif');
    const statOnlineEl = document.getElementById('stat-online');

    if (statTotalEl) statTotalEl.innerText = total;
    if (statPendingEl) statPendingEl.innerText = pending;
    if (statAktifEl) statAktifEl.innerText = aktif;
    if (statOnlineEl) statOnlineEl.innerText = online;

    // Update Pagination UI
    const paginationInfoEl = document.getElementById('pagination-info');
    const btnPrevEl = document.getElementById('btn-prev-page');
    const btnNextEl = document.getElementById('btn-next-page');

    if (paginationInfoEl) {
        if (totalItems === 0) {
            paginationInfoEl.innerText = "Menampilkan 0 - 0 dari 0 pengguna";
        } else {
            paginationInfoEl.innerText = `Menampilkan ${startIndex + 1} - ${endIndex} dari ${totalItems} pengguna`;
        }
    }

    if (btnPrevEl) btnPrevEl.disabled = (adminCurrentPage === 1);
    if (btnNextEl) btnNextEl.disabled = (adminCurrentPage === totalPages);
}

// Fungsi kontrol paginasi pengguna
function changePageSize(val) {
    adminPageSize = parseInt(val, 10);
    adminCurrentPage = 1;
    renderAdminTable(adminUsersList);
}

function prevAdminPage() {
    if (adminCurrentPage > 1) {
        adminCurrentPage--;
        renderAdminTable(adminUsersList);
    }
}

function nextAdminPage() {
    const pesertaList = adminUsersList.filter(u => u.role !== 'Admin');
    const totalPages = Math.ceil(pesertaList.length / adminPageSize) || 1;
    if (adminCurrentPage < totalPages) {
        adminCurrentPage++;
        renderAdminTable(adminUsersList);
    }
}

async function actionACC(username) {
    if(!confirm(`Apakah Anda yakin ingin Meng-ACC akun "${username}"?\n(Sistem akan memberikan masa aktif default 30 Hari)`)) return;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'acc_user', targetUser: username })
        });
        const resData = await response.json();
        if(resData.status === 'success') {
            alert(`✅ Akun ${username} berhasil di-ACC dan telah aktif.`);
            loadAdminData(); // Refresh Data
        } else {
            alert("❌ Gagal: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
}

async function toggleStatus(username, targetStatus) {
    const confirmMsg = targetStatus === 'Nonaktif' 
        ? `Apakah Anda yakin ingin menonaktifkan akun "${username}"?\n(User tidak akan bisa login)`
        : `Apakah Anda yakin ingin mengaktifkan kembali akun "${username}"?`;
        
    if(!confirm(confirmMsg)) return;

    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'toggle_status', targetUser: username, status: targetStatus })
        });
        const resData = await response.json();
        if(resData.status === 'success') {
            alert(`✅ Akun ${username} berhasil diubah statusnya menjadi ${targetStatus}.`);
            loadAdminData(); // Refresh Data
        } else {
            alert("❌ Gagal: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
}

async function deleteUser(username) {
    if(!confirm(`⚠️ WARNING: Apakah Anda yakin ingin menghapus akun "${username}" secara permanen dari database?\n(Tindakan ini tidak dapat dibatalkan!)`)) return;

    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'delete_user', targetUser: username })
        });
        const resData = await response.json();
        if(resData.status === 'success') {
            alert(`✅ Akun ${username} berhasil dihapus dari database.`);
            loadAdminData(); // Refresh Data
        } else {
            alert("❌ Gagal: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
}

function openExpiryModal(username) {
    const usernameEl = document.getElementById('modal-username');
    const userHiddenEl = document.getElementById('modal-user-hidden');
    const expiryDaysEl = document.getElementById('input-expiry-days');
    const modalEl = document.getElementById('modal-expiry');

    if (usernameEl) usernameEl.innerText = username;
    if (userHiddenEl) userHiddenEl.value = username;
    if (expiryDaysEl) expiryDaysEl.value = '';
    if (modalEl) modalEl.classList.remove('hidden');
}

function closeModal() {
    const modalEl = document.getElementById('modal-expiry');
    if (modalEl) modalEl.classList.add('hidden');
}

async function saveExpiry() {
    const usernameEl = document.getElementById('modal-user-hidden');
    const daysEl = document.getElementById('input-expiry-days');
    const btn = document.getElementById('btn-save-expiry');

    if (!usernameEl || !daysEl || !btn) return;

    const username = usernameEl.value;
    const days = daysEl.value;

    if(!days || isNaN(days) || days < 1) {
        alert("Mohon masukkan jumlah hari dengan benar!");
        return;
    }

    btn.innerText = "Menyimpan Data...";
    btn.disabled = true;

    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({ action: 'set_expiry', targetUser: username, days: parseInt(days) })
        });
        const resData = await response.json();
        if(resData.status === 'success') {
            alert(`✅ Sukses! Masa aktif ${username} telah ditambahkan sebanyak ${days} hari dari sekarang.`);
            closeModal();
            loadAdminData(); // Refresh data
        } else {
            alert("❌ Gagal: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
    
    btn.innerText = "Simpan Perpanjangan";
    btn.disabled = false;
}

// ==========================================
// TABS & KEY GENERATOR ADMIN PANEL
// ==========================================
function switchAdminTab(tabId) {
    const tabUsers = document.getElementById('admin-tab-users');
    const tabKeys = document.getElementById('admin-tab-keys');
    const tabStats = document.getElementById('admin-tab-stats');
    const btnUsers = document.getElementById('tab-btn-users');
    const btnKeys = document.getElementById('tab-btn-keys');
    const btnStats = document.getElementById('tab-btn-stats');
    
    if (tabUsers) tabUsers.classList.add('hidden');
    if (tabKeys) tabKeys.classList.add('hidden');
    if (tabStats) tabStats.classList.add('hidden');
    
    if (btnUsers) btnUsers.className = "px-4 py-2 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-bold text-sm transition focus:outline-none";
    if (btnKeys) btnKeys.className = "px-4 py-2 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-bold text-sm transition focus:outline-none";
    if (btnStats) btnStats.className = "px-4 py-2 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-bold text-sm transition focus:outline-none";
    
    if (tabId === 'users') {
        if (tabUsers) tabUsers.classList.remove('hidden');
        if (btnUsers) btnUsers.className = "px-4 py-2 border-b-2 border-blue-600 text-blue-600 font-bold text-sm transition focus:outline-none";
        loadAdminData();
    } else if (tabId === 'keys') {
        if (tabKeys) tabKeys.classList.remove('hidden');
        if (btnKeys) btnKeys.className = "px-4 py-2 border-b-2 border-blue-600 text-blue-600 font-bold text-sm transition focus:outline-none";
        loadAdminKeys();
    } else if (tabId === 'stats') {
        if (tabStats) tabStats.classList.remove('hidden');
        if (btnStats) btnStats.className = "px-4 py-2 border-b-2 border-blue-600 text-blue-600 font-bold text-sm transition focus:outline-none";
        loadAdminStats();
    }
}

async function handleGenerateKey() {
    const selectEl = document.getElementById('generate-key-type');
    const btn = document.getElementById('btn-generate-key');
    if (!selectEl || !btn) return;
    
    const type = selectEl.value;
    btn.innerText = "Generating...";
    btn.disabled = true;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'generate_key',
                type: type,
                adminUser: activeSession.username
            })
        });
        const resData = await response.json();
        
        if (resData.status === 'success') {
            const container = document.getElementById('generated-key-container');
            const input = document.getElementById('input-generated-key');
            if (container && input) {
                input.value = resData.key;
                container.classList.remove('hidden');
            }
            loadAdminKeys(); // Refresh list
        } else {
            alert("❌ Gagal generate key: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
    
    btn.innerText = "Hasilkan Key Baru";
    btn.disabled = false;
}

function copyGeneratedKey() {
    const input = document.getElementById('input-generated-key');
    if (input && input.value) {
        input.select();
        document.execCommand('copy');
        alert("📋 Key disalin ke clipboard!");
    }
}

function copyKeyFromTable(keyStr) {
    const tempInput = document.createElement("input");
    tempInput.value = keyStr;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand("copy");
    document.body.removeChild(tempInput);
    alert("📋 Key berhasil disalin!");
}

async function loadAdminKeys() {
    const tbody = document.getElementById('keys-table-body');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-gray-500">Memuat key...</td></tr>`;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'get_keys',
                adminUser: activeSession.username
            })
        });
        const resData = await response.json();
        
        if (resData.status === 'success') {
            adminKeysList = resData.data || [];
            adminKeysCurrentPage = 1;
            renderKeysTable(adminKeysList);
        } else {
            tbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-red-500">Gagal memuat: ${resData.message}</td></tr>`;
        }
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-red-500">Koneksi gagal.</td></tr>`;
    }
}

function renderKeysTable(keys) {
    const tbody = document.getElementById('keys-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    // Paginasi rendering tabel key
    const totalItems = keys.length;
    const totalPages = Math.ceil(totalItems / adminKeysPageSize) || 1;

    if (adminKeysCurrentPage > totalPages) {
        adminKeysCurrentPage = totalPages;
    }
    if (adminKeysCurrentPage < 1) {
        adminKeysCurrentPage = 1;
    }

    const startIndex = (adminKeysCurrentPage - 1) * adminKeysPageSize;
    const endIndex = Math.min(startIndex + adminKeysPageSize, totalItems);
    const paginatedList = keys.slice(startIndex, endIndex);

    paginatedList.forEach(k => {
        let displayType = 'Modul Ajar (API KEY)';
        if (k.type === 'kelengkapan-modul-api') displayType = 'Kelengkapan Modul (API KEY)';
        if (k.type === 'modul-kokulikuler') displayType = 'Modul Kokulikuler (API KEY)';
        const displayUser = k.used_by || '-';
        
        // Parse tanggal dibuat dan hitung mundur
        const createdDate = parseGASDate(k.created_date);
        let displayCreatedDate = k.created_date || '-';
        let countdownText = '<span class="text-gray-400">-</span>';
        let isExpired = false;
        
        if (createdDate) {
            // Tampilkan tanggal dibuat yang rapi (hanya tanggal & waktu dasar)
            const dateParts = displayCreatedDate.split(' ');
            if (dateParts.length > 1) {
                const timeParts = dateParts[1].split(':');
                displayCreatedDate = `${dateParts[0]} ${timeParts[0]}:${timeParts[1]}`;
            }
            
            const expiryTime = createdDate.getTime() + (30 * 24 * 60 * 60 * 1000); // 30 hari
            const timeRemaining = expiryTime - Date.now();
            
            if (timeRemaining <= 0) {
                countdownText = '<span class="text-red-500 font-bold">Expired</span>';
                isExpired = true;
            } else {
                const days = Math.floor(timeRemaining / (24 * 60 * 60 * 1000));
                const hours = Math.floor((timeRemaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
                const minutes = Math.floor((timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
                
                if (days > 0) {
                    countdownText = `<span class="text-blue-600 font-bold">${days} hari ${hours} jam</span>`;
                } else if (hours > 0) {
                    countdownText = `<span class="text-amber-600 font-bold">${hours} jam ${minutes} mnt</span>`;
                } else {
                    countdownText = `<span class="text-rose-600 font-bold animate-pulse">${minutes} mnt</span>`;
                }
            }
        }
        
        // Set Badge status
        let statusBadge = '';
        if (k.status === 'Aktif') {
            if (isExpired) {
                statusBadge = '<span class="bg-red-100 text-red-700 px-2 py-0.5 rounded text-xs font-bold">Expired</span>';
            } else {
                statusBadge = '<span class="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs font-bold">Aktif</span>';
            }
        } else {
            statusBadge = '<span class="bg-gray-100 text-gray-500 px-2 py-0.5 rounded text-xs font-bold">Digunakan</span>';
            countdownText = '<span class="text-gray-400">-</span>';
        }
        
        // Setup tombol Aksi
        let actionButtons = '';
        if (k.status !== 'Aktif' || isExpired) {
            actionButtons = `
                <div class="flex items-center justify-center gap-1.5">
                    <button onclick="reactivateKey('${k.key}')" class="bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-1 rounded text-xs font-bold transition shadow-sm" title="Aktifkan/Reaktivasi kembali key ini">Aktifkan Lagi</button>
                    <button onclick="deleteKey('${k.key}')" class="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs font-bold transition shadow-sm">Hapus</button>
                </div>
            `;
        } else {
            actionButtons = `
                <div class="flex items-center justify-center gap-1.5">
                    <button onclick="deleteKey('${k.key}')" class="bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded text-xs font-bold transition shadow-sm">Hapus</button>
                </div>
            `;
        }
        
        const tr = document.createElement('tr');
        tr.className = 'border-b hover:bg-gray-50';
        tr.innerHTML = `
            <td class="p-3 font-mono font-bold text-slate-700">
                <div class="flex items-center gap-2">
                    <span>${k.key}</span>
                    <button onclick="copyKeyFromTable('${k.key}')" class="text-blue-500 hover:text-blue-700 p-1 bg-blue-50 rounded" title="Copy Key">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    </button>
                </div>
            </td>
            <td class="p-3">${displayType}</td>
            <td class="p-3 text-center text-gray-600 font-mono text-xs">${displayCreatedDate}</td>
            <td class="p-3 text-center text-xs">${countdownText}</td>
            <td class="p-3 text-center">${statusBadge}</td>
            <td class="p-3 font-bold">${displayUser}</td>
            <td class="p-3 text-center">${actionButtons}</td>
        `;
        tbody.appendChild(tr);
    });
    
    if (totalItems === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-gray-500 italic">Belum ada key yang dibuat.</td></tr>`;
    }

    // Update Pagination UI
    const paginationInfoEl = document.getElementById('pagination-keys-info');
    const btnPrevEl = document.getElementById('btn-prev-keys-page');
    const btnNextEl = document.getElementById('btn-next-keys-page');

    if (paginationInfoEl) {
        if (totalItems === 0) {
            paginationInfoEl.innerText = "Menampilkan 0 - 0 dari 0 key";
        } else {
            paginationInfoEl.innerText = `Menampilkan ${startIndex + 1} - ${endIndex} dari ${totalItems} key`;
        }
    }

    if (btnPrevEl) btnPrevEl.disabled = (adminKeysCurrentPage === 1);
    if (btnNextEl) btnNextEl.disabled = (adminKeysCurrentPage === totalPages);
}

// Fungsi kontrol paginasi key generator
function changeKeysPageSize(val) {
    adminKeysPageSize = parseInt(val, 10);
    adminKeysCurrentPage = 1;
    renderKeysTable(adminKeysList);
}

function prevKeysPage() {
    if (adminKeysCurrentPage > 1) {
        adminKeysCurrentPage--;
        renderKeysTable(adminKeysList);
    }
}

function nextKeysPage() {
    const totalPages = Math.ceil(adminKeysList.length / adminKeysPageSize) || 1;
    if (adminKeysCurrentPage < totalPages) {
        adminKeysCurrentPage++;
        renderKeysTable(adminKeysList);
    }
}

async function deleteKey(key) {
    if (!confirm(`Apakah Anda yakin ingin menghapus key "${key}"?`)) return;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'delete_key',
                key: key,
                adminUser: activeSession.username
            })
        });
        const resData = await response.json();
        if (resData.status === 'success') {
            loadAdminKeys();
        } else {
            alert("❌ Gagal menghapus key: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
}

// Fungsi reaktivasi key generator
async function reactivateKey(key) {
    if (!confirm(`Apakah Anda yakin ingin mengaktifkan kembali key "${key}"?\nIni akan mereset status key menjadi Aktif dan memulai ulang masa aktif 30 hari.`)) return;
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'reactivate_key',
                key: key,
                adminUser: activeSession.username
            })
        });
        const resData = await response.json();
        if (resData.status === 'success') {
            alert("✅ Key berhasil diaktifkan kembali!");
            loadAdminKeys();
        } else {
            alert("❌ Gagal mengaktifkan kembali key: " + resData.message);
        }
    } catch(e) {
        alert("❌ Terjadi kesalahan jaringan.");
    }
}

// Helper parsing tanggal format GAS (dd/MM/yyyy HH:mm:ss) ke Date object
function parseGASDate(dateStr) {
    if (!dateStr || dateStr === '-') return null;
    try {
        const parts = dateStr.toString().split(' ');
        if (parts.length < 1) return null;
        const dateParts = parts[0].split('/');
        if (dateParts.length < 3) return null;
        
        const day = parseInt(dateParts[0], 10);
        const month = parseInt(dateParts[1], 10) - 1;
        const year = parseInt(dateParts[2], 10);
        
        let hours = 0, minutes = 0, seconds = 0;
        if (parts.length > 1) {
            const timeParts = parts[1].split(':');
            if (timeParts.length >= 3) {
                hours = parseInt(timeParts[0], 10);
                minutes = parseInt(timeParts[1], 10);
                seconds = parseInt(timeParts[2], 10);
            }
        }
        return new Date(year, month, day, hours, minutes, seconds);
    } catch(e) {
        return null;
    }
}

// ==========================================
// PELACAKAN AKTIVITAS & STATISTIK PENGGUNAAN
// ==========================================

// Fungsi untuk mencatat aktivitas penggunaan fitur/kartu
async function logFeatureUsage(featureType) {
    if (!activeSession || !activeSession.username) return;
    try {
        fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'log_activity',
                username: activeSession.username,
                feature: featureType
            })
        });
    } catch (e) {
        console.warn("Gagal mencatat log aktivitas:", e);
    }
}

async function loadAdminStats() {
    const featureStatsContainer = document.getElementById('feature-stats-container');
    const tbody = document.getElementById('stats-table-body');
    
    if (featureStatsContainer) {
        featureStatsContainer.innerHTML = '<div class="p-8 text-center text-gray-500">Memuat statistik...</div>';
    }
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="3" class="p-6 text-center text-gray-500">Memuat log aktivitas...</td></tr>';
    }
    
    try {
        const response = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                action: 'get_activity_stats',
                adminUser: activeSession.username
            })
        });
        const resData = await response.json();
        
        if (resData.status === 'success') {
            adminLastStatsData = resData.stats || null;
            adminLogsList = resData.logs || [];
            adminLogsCurrentPage = 1;
            renderAdminStats(resData.stats, adminLogsList);
        } else {
            if (tbody) tbody.innerHTML = `<tr><td colspan="3" class="p-6 text-center text-red-500">Gagal memuat: ${resData.message}</td></tr>`;
        }
    } catch (e) {
        if (tbody) tbody.innerHTML = '<tr><td colspan="3" class="p-6 text-center text-red-500">Koneksi gagal.</td></tr>';
    }
}

function renderAdminStats(stats, logs) {
    const featureStatsContainer = document.getElementById('feature-stats-container');
    const tbody = document.getElementById('stats-table-body');
    
    if (featureStatsContainer) {
        featureStatsContainer.innerHTML = '';
        
        const featureNames = {
            'modul-ajar': 'Modul Ajar',
            'kelengkapan-modul': 'Kelengkapan Modul',
            'modul-ajar-api': 'Modul Ajar (API KEY)',
            'kelengkapan-modul-api': 'Kelengkapan Modul (API KEY)',
            'modul-kokulikuler': 'Modul Kokulikuler'
        };
        
        const allFeatures = ['modul-ajar', 'kelengkapan-modul', 'modul-ajar-api', 'kelengkapan-modul-api', 'modul-kokulikuler'];
        
        allFeatures.forEach(feat => {
            const count = stats[feat] || 0;
            const displayName = featureNames[feat] || feat;
            
            let progressColor = 'bg-blue-600';
            if (feat === 'kelengkapan-modul') progressColor = 'bg-emerald-600';
            if (feat === 'modul-ajar-api') progressColor = 'bg-amber-500';
            if (feat === 'kelengkapan-modul-api') progressColor = 'bg-rose-500';
            if (feat === 'modul-kokulikuler') progressColor = 'bg-purple-600';
            
            const div = document.createElement('div');
            div.className = 'border-b pb-3';
            div.innerHTML = `
                <div class="flex justify-between items-center mb-1 text-sm">
                    <span class="font-bold text-gray-700">${displayName}</span>
                    <span class="font-bold text-gray-900">${count} kali</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                    <div class="${progressColor} h-2 rounded-full" style="width: ${Math.min(100, count > 0 ? (count * 5) : 0)}%"></div>
                </div>
            `;
            featureStatsContainer.appendChild(div);
        });
    }
    
    if (tbody) {
        tbody.innerHTML = '';
        
        const featureNames = {
            'modul-ajar': '<span class="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-semibold">Modul Ajar</span>',
            'kelengkapan-modul': '<span class="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs font-semibold">Kelengkapan Modul</span>',
            'modul-ajar-api': '<span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-xs font-semibold">Modul Ajar (API KEY)</span>',
            'kelengkapan-modul-api': '<span class="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-xs font-semibold">Kelengkapan Modul (API KEY)</span>',
            'modul-kokulikuler': '<span class="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-xs font-semibold">Modul Kokulikuler</span>'
        };
        
        // Paginasi rendering tabel log
        const totalItems = logs.length;
        const totalPages = Math.ceil(totalItems / adminLogsPageSize) || 1;

        if (adminLogsCurrentPage > totalPages) {
            adminLogsCurrentPage = totalPages;
        }
        if (adminLogsCurrentPage < 1) {
            adminLogsCurrentPage = 1;
        }

        const startIndex = (adminLogsCurrentPage - 1) * adminLogsPageSize;
        const endIndex = Math.min(startIndex + adminLogsPageSize, totalItems);
        const paginatedList = logs.slice(startIndex, endIndex);

        paginatedList.forEach(log => {
            const displayFeature = featureNames[log.feature] || `<span class="bg-gray-100 text-gray-800 px-2 py-0.5 rounded text-xs font-semibold">${log.feature}</span>`;
            
            const tr = document.createElement('tr');
            tr.className = 'border-b hover:bg-gray-50';
            tr.innerHTML = `
                <td class="p-3 text-gray-600 font-mono">${log.timestamp}</td>
                <td class="p-3 font-bold text-slate-800">${log.username}</td>
                <td class="p-3">${displayFeature}</td>
            `;
            tbody.appendChild(tr);
        });
        
        if (totalItems === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="p-6 text-center text-gray-500 italic">Belum ada riwayat akses tercatat.</td></tr>';
        }

        // Update Pagination UI
        const paginationInfoEl = document.getElementById('pagination-logs-info');
        const btnPrevEl = document.getElementById('btn-prev-logs-page');
        const btnNextEl = document.getElementById('btn-next-logs-page');

        if (paginationInfoEl) {
            if (totalItems === 0) {
                paginationInfoEl.innerText = "Menampilkan 0 - 0 dari 0 riwayat";
            } else {
                paginationInfoEl.innerText = `Menampilkan ${startIndex + 1} - ${endIndex} dari ${totalItems} riwayat`;
            }
        }

        if (btnPrevEl) btnPrevEl.disabled = (adminLogsCurrentPage === 1);
        if (btnNextEl) btnNextEl.disabled = (adminLogsCurrentPage === totalPages);
    }

    // Gambar diagram batang dan lingkaran
    renderCharts(stats);
}

// Fungsi kontrol paginasi log aktivitas
function changeLogsPageSize(val) {
    adminLogsPageSize = parseInt(val, 10);
    adminLogsCurrentPage = 1;
    if (adminLastStatsData) {
        renderAdminStats(adminLastStatsData, adminLogsList);
    }
}

function prevLogsPage() {
    if (adminLogsCurrentPage > 1) {
        adminLogsCurrentPage--;
        if (adminLastStatsData) {
            renderAdminStats(adminLastStatsData, adminLogsList);
        }
    }
}

function nextLogsPage() {
    const totalPages = Math.ceil(adminLogsList.length / adminLogsPageSize) || 1;
    if (adminLogsCurrentPage < totalPages) {
        adminLogsCurrentPage++;
        if (adminLastStatsData) {
            renderAdminStats(adminLastStatsData, adminLogsList);
        }
    }
}

// Fungsi merender grafik menggunakan Chart.js
function renderCharts(stats) {
    const featureNames = {
        'modul-ajar': 'Modul Ajar',
        'kelengkapan-modul': 'Kelengkapan Modul',
        'modul-ajar-api': 'Modul Ajar (API)',
        'kelengkapan-modul-api': 'Kelengkapan Modul (API)',
        'modul-kokulikuler': 'Modul Kokulikuler'
    };
    
    const allFeatures = ['modul-ajar', 'kelengkapan-modul', 'modul-ajar-api', 'kelengkapan-modul-api', 'modul-kokulikuler'];
    const labels = allFeatures.map(feat => featureNames[feat] || feat);
    const dataValues = allFeatures.map(feat => stats[feat] || 0);
    
    const backgroundColors = [
        'rgba(59, 130, 246, 0.75)',  // Blue
        'rgba(16, 185, 129, 0.75)',  // Emerald
        'rgba(245, 158, 11, 0.75)',  // Amber
        'rgba(244, 63, 94, 0.75)',   // Rose
        'rgba(147, 51, 234, 0.75)'   // Purple
    ];
    
    const borderColors = [
        'rgb(59, 130, 246)',
        'rgb(16, 185, 129)',
        'rgb(245, 158, 11)',
        'rgb(244, 63, 94)',
        'rgb(147, 51, 234)'
    ];

    // 1. Render Diagram Batang (Bar Chart)
    const ctxBar = document.getElementById('chart-bar-stats');
    if (ctxBar) {
        if (myBarChart) {
            myBarChart.destroy();
        }
        myBarChart = new Chart(ctxBar, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Jumlah Akses',
                    data: dataValues,
                    backgroundColor: backgroundColors,
                    borderColor: borderColors,
                    borderWidth: 1.5,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0,
                            color: '#4b5563'
                        },
                        grid: {
                            color: '#e5e7eb'
                        }
                    },
                    x: {
                        ticks: {
                            color: '#4b5563',
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // 2. Render Diagram Lingkaran (Pie Chart)
    const ctxPie = document.getElementById('chart-pie-stats');
    if (ctxPie) {
        if (myPieChart) {
            myPieChart.destroy();
        }
        myPieChart = new Chart(ctxPie, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: dataValues,
                    backgroundColor: backgroundColors,
                    borderColor: '#ffffff',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            boxWidth: 12,
                            font: {
                                size: 10
                            },
                            color: '#4b5563'
                        }
                    }
                }
            }
        });
    }
}

// ==========================================
// DETEKSI DAN BLOKIR INSPECT ELEMENT / DEVTOOLS
// ==========================================
(function() {
    let devtoolsOpen = false;

    // Fungsi pemblokiran total
    function blockAccess() {
        if (devtoolsOpen) return;
        devtoolsOpen = true;
        
        // Hapus total isi dokumen & ganti dengan lock screen premium
        document.body.innerHTML = `
            <div style="background-color:#0f172a;color:#ef4444;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;font-family:'Segoe UI',sans-serif;font-size:24px;font-weight:bold;flex-direction:column;gap:16px;z-index:2147483647;position:fixed;top:0;left:0;text-align:center;padding:20px;box-sizing:border-box;">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:16px;"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <div>🔒 AKSES DITOLAK (ACCESS BLOCKED)</div>
                <div style="font-size:16px;color:#94a3b8;max-w:500px;line-height:1.6;font-weight:normal;">Terdeteksi upaya inspeksi kode atau membuka Developer Tools. Akses aplikasi ini diblokir demi keamanan konten. Silakan tutup Developer Tools dan muat ulang halaman.</div>
            </div>
        `;
        
        // Loop debugger tanpa batas untuk membekukan konsol developer
        setInterval(function() {
            debugger;
        }, 50);
    }

    // Metode 1: Deteksi perbedaan ukuran Window (Jika DevTools docked)
    const threshold = 160;
    setInterval(function() {
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;
        if (widthThreshold || heightThreshold) {
            blockAccess();
        }
    }, 500);

    // Metode 2: Getter Objek Konsol (Bekerja jika DevTools undocked/docked)
    const element = new Image();
    Object.defineProperty(element, 'id', {
        get: function() {
            blockAccess();
        }
    });
    setInterval(function() {
        console.log(element);
        console.clear();
    }, 1000);
})();
