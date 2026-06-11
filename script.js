// ==============================
// Default state Desk/Panel (agar export PDF/Excel tidak error bila UI Desk/Panel belum terpasang)
// ==============================
let currentDeskPanelMode = 'off'; // 'off' | 'desk' | 'panel'
let currentDeskPanelCount = 1;
const deletedDeskPanelCards = new Set();


// ==============================
// Mode existing: tabel titik
// ==============================




// Fungsi untuk menghasilkan tabel berdasarkan jumlah titik pengukuran
function generateTable() {
    const titikPengukuran = document.getElementById('titikPengukuran').value;
    const tableBody = document.getElementById('tableBody');



    // Clear existing rows
    tableBody.innerHTML = '';

    // Generate rows based on selected number of measurement points
    for (let i = 1; i <= titikPengukuran; i++) {
        const row = document.createElement('tr');

        row.innerHTML = `
            <td>${i}</td>
            <td>Titik ${i}</td>
            <td>
                <input type="number" id="lux-${i}" placeholder="Masukkan lux" min="0" step="0.01">
            </td>
            <td>
                <button class="delete-btn" onclick="deleteRow(${i})">Hapus</button>
            </td>
        `;

        tableBody.appendChild(row);
    }

    // Reset result
    document.getElementById('averageResult').textContent = '-';

    // Set up Enter-to-next behavior for lux inputs
    setupLuxEnterNavigation();
}

// Fungsi untuk mengaktifkan behavior saat Enter ditekan di input lux
function setupLuxEnterNavigation() {
    const titikPengukuranEl = document.getElementById('titikPengukuran');
    const titikPengukuran = parseInt(titikPengukuranEl ? titikPengukuranEl.value : '0', 10);

    // Jika jumlah titik belum ada/valid, abaikan
    if (!Number.isFinite(titikPengukuran) || titikPengukuran <= 0) return;

    for (let i = 1; i <= titikPengukuran; i++) {
        const input = document.getElementById(`lux-${i}`);
        if (!input) continue;

        // Pastikan tidak dobel-bind listener
        input.onkeydown = null;

        input.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;

            e.preventDefault();

            const nextIndex = i + 1;
            if (nextIndex <= titikPengukuran) {
                const nextInput = document.getElementById(`lux-${nextIndex}`);
                if (nextInput) {
                    nextInput.focus();
                    nextInput.select();
                }
            }
        });
    }
}

// Fungsi untuk menghapus baris
function deleteRow(rowNumber) {
    const row = document.querySelector(`#lux-${rowNumber}`).closest('tr');
    row.remove();

    // Re-number the rows
    const rows = document.querySelectorAll('#tableBody tr');
    rows.forEach((row, index) => {
        row.cells[0].textContent = index + 1;
        row.cells[1].textContent = `Titik ${index + 1}`;
    });

    // Update delete button onclick
    const deleteButtons = document.querySelectorAll('.delete-btn');
    deleteButtons.forEach((btn, index) => {
        btn.setAttribute('onclick', `deleteRow(${index + 1})`);
    });

    // Update input id
    const inputs = document.querySelectorAll('#tableBody input');
    inputs.forEach((input, index) => {
        input.id = `lux-${index + 1}`;
    });

    // Update navigation after renumbering
    const titikPengukuranEl = document.getElementById('titikPengukuran');
    if (titikPengukuranEl) {
        titikPengukuranEl.value = String(inputs.length);
    }
    setupLuxEnterNavigation();
}

// Isi otomatis lux ke setiap titik berdasarkan input user
// User mengisi format angka dipisahkan spasi/koma/titik koma, urut sesuai nomor titik.
function submitLuxToAllPoints() {
    const bulkLuxInput = document.getElementById('bulkLuxInput');
    const titikPengukuran = parseInt(document.getElementById('titikPengukuran').value, 10);

    if (!bulkLuxInput) return;

    const raw = (bulkLuxInput.value || '').trim();
    if (!raw) return;

    const tokens = raw
        .split(/[\s,;]+/)
        .map(t => t.trim())
        .filter(Boolean);

    if (!Number.isFinite(titikPengukuran) || titikPengukuran <= 0) return;

    // Mode baru:
    // - Jika user isi 1 angka saja, artikan sebagai lux untuk Titik 1, lalu auto isi bertahap ke titik berikutnya:
    //   lux-1 = angka
    //   lux-2 = angka
    //   dst (mengikuti instruksi: klik submit langsung terisi ke titik 1, lalu jika submit lagi akan mengisi titik berikutnya)
    // - Untuk menjaga perilaku “bertahap”, kita ambil 1 angka pertama sebagai baseLux.
    if (tokens.length < 1) return;

    const baseLux = parseFloat(tokens[0]);
    if (isNaN(baseLux) || baseLux < 0) return;

    // Tentukan titik mana yang kosong berikutnya.
    // Isi dari titik pertama yang masih kosong.
    for (let i = 1; i <= titikPengukuran; i++) {
        const input = document.getElementById(`lux-${i}`);
        if (!input) continue;

        // kosong berarti tidak ada value / string kosong
        if (input.value === '' || input.value === null || input.value === undefined) {
            input.value = baseLux;
            break;
        }
    }

    // Jika semua sudah terisi, tetap isi dari titik terakhir yang ada (agar tidak silent).
    // Namun rata-rata tetap dikalkulasi dari semua yang terisi.
    calculateAverage();
}


// Fungsi untuk menghitung rata-rata
function calculateAverage() {
    const titikPengukuran = parseInt(document.getElementById('titikPengukuran').value);
    let totalLux = 0;
    let count = 0;

    for (let i = 1; i <= titikPengukuran; i++) {
        const luxInput = document.getElementById(`lux-${i}`);
        if (luxInput && luxInput.value !== '') {
            const luxValue = parseFloat(luxInput.value);
            if (!isNaN(luxValue) && luxValue >= 0) {
                totalLux += luxValue;
                count++;
            }
        }
    }

    const resultElement = document.getElementById('averageResult');

    if (count === 0) {
        alert('Mohon masukkan setidaknya satu nilai lux!');
        resultElement.textContent = '-';
        return;
    }

    const average = totalLux / count;
    resultElement.textContent = average.toFixed(2);

    return average;
}

// Fungsi untuk export ke Excel
function exportToExcel() {
    // Get input values
    const lokasi = document.getElementById('lokasi').value.trim();

    const tanggal = document.getElementById('tanggal').value;
    const jam = document.getElementById('jam').value;
    const titikPengukuran = document.getElementById('titikPengukuran').value;
    const averageResult = document.getElementById('averageResult').textContent;


    // Jika mode Desk/Panel aktif, export desk/panel saja
    if (currentDeskPanelMode !== 'off') {
        if (!lokasi) {
            alert('Mohon masukkan nama lokasi!');
            return;
        }
        if (!tanggal) {
            alert('Mohon pilih tanggal!');
            return;
        }
        if (!jam) {
            alert('Mohon pilih jam!');
            return;
        }
        if (averageResult === '-') {
            alert('Mohon hitung rata-rata terlebih dahulu!');
            return;
        }

        const safeCount = Number.isFinite(currentDeskPanelCount) && currentDeskPanelCount > 0 ? currentDeskPanelCount : 1;

        const posMap = {
            tl: 'Kiri Atas',
            tr: 'Kanan Atas',
            bl: 'Kiri Bawah',
            br: 'Kanan Bawah',
        };

        let luxRows = [];
        for (let i = 1; i <= safeCount; i++) {
            if (deletedDeskPanelCards.has(i)) continue;

            for (const posKey of Object.keys(posMap)) {
                const el = document.getElementById(`lux-${currentDeskPanelMode}-${i}-${posKey}`);
                if (!el || el.value === '') continue;
                luxRows.push({
                    index: i,
                    posisi: posMap[posKey],
                    lux: el.value,
                });
            }
        }

        if (luxRows.length === 0) {
            alert('Mohon masukkan setidaknya satu nilai lux!');
            return;
        }

        const catatanInput = document.getElementById('catatanInput');
        const catatanText = catatanInput ? catatanInput.value.trim() : '';

        let csvContent = '\uFEFF';
        csvContent += 'PENGUKURAN PENCAHAYAAN\n';
        csvContent += '\n';
        csvContent += 'Nama Lokasi,' + lokasi + '\n';
        csvContent += 'Tanggal,' + tanggal + '\n';
        csvContent += 'Jam,' + jam + '\n';
        csvContent += 'Mode,' + (currentDeskPanelMode === 'desk' ? 'Desk' : 'Panel') + '\n';
        csvContent += 'Jumlah,' + safeCount + '\n';
        csvContent += '\n';
        csvContent += 'No.,Posisi,Level Lux (lux)\n';

        luxRows.forEach(function(row) {
            csvContent += row.index + ',' + row.posisi + ',' + row.lux + '\n';
        });

        csvContent += '\n';
        csvContent += 'Rata-rata Pencahayaan,' + averageResult + ' lux\n';
        if (catatanText) {
            csvContent += '\n';
            csvContent += 'Catatan,' + catatanText + '\n';
        }

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

const fileName = 'Pencahayaan_' + (lokasi || 'Lokasi').replace(/\s+/g, '_') + '_' + tanggal + '.csv';


        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        alert('Data Desk/Panel berhasil di-export ke Excel!');
        return;
    }


    // Validate required fields
    if (!lokasi) {
        alert('Mohon masukkan nama lokasi!');
        return;
    }
    if (!tanggal) {
        alert('Mohon pilih tanggal!');
        return;
    }
    if (!jam) {
        alert('Mohon pilih jam!');
        return;
    }
    if (averageResult === '-') {
        alert('Mohon hitung rata-rata terlebih dahulu!');
        return;
    }

    // Collect lux data
    let luxData = [];
    for (let i = 1; i <= titikPengukuran; i++) {
        const luxInput = document.getElementById(`lux-${i}`);
        if (luxInput && luxInput.value !== '') {
            luxData.push({
                no: i,
                titik: `Titik ${i}`,
                lux: luxInput.value
            });
        }
    }

    if (luxData.length === 0) {
        alert('Mohon masukkan setidaknya satu nilai lux!');
        return;
    }

    const catatanInput = document.getElementById('catatanInput');
    const catatanText = catatanInput ? catatanInput.value.trim() : '';

    // Create CSV content
    let csvContent = '\uFEFF'; // BOM for UTF-8
    csvContent += 'PENGUKURAN PENCAHAYAAN\n';
    csvContent += '\n';
    csvContent += 'Nama Lokasi,' + lokasi + '\n';
    csvContent += 'Tanggal,' + tanggal + '\n';
    csvContent += 'Jam,' + jam + '\n';
    csvContent += 'Jumlah Titik Pengukuran,' + titikPengukuran + '\n';
    csvContent += '\n';
    csvContent += 'No.,Titik Pengukuran,Level Lux (lux)\n';

    luxData.forEach(function(row) {
        csvContent += row.no + ',' + row.titik + ',' + row.lux + '\n';
    });

    csvContent += '\n';
    csvContent += 'Rata-rata Pencahayaan,' + averageResult + ' lux\n';
    if (catatanText) {
        csvContent += '\n';
        csvContent += 'Catatan,' + catatanText + '\n';
    }

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    // Create filename with location and date
    const fileName = 'Pencahayaan_' + lokasi.replace(/\s+/g, '_') + '_' + tanggal + '.csv';

    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert('Data berhasil di-export ke Excel!');
}

// Fungsi untuk export ke PDF
function exportToPdf() {
    const lokasi = document.getElementById('lokasi').value.trim();
    const tanggal = document.getElementById('tanggal').value;
    const jam = document.getElementById('jam').value;
    const titikPengukuran = document.getElementById('titikPengukuran').value;
    const averageResult = document.getElementById('averageResult').textContent;

    // Validasi input
    if (!lokasi) {
        alert('Mohon masukkan nama lokasi terlebih dahulu!');
        document.getElementById('lokasi').focus();
        return;
    }
    if (!tanggal) {
        alert('Mohon pilih tanggal!');
        return;
    }
    if (!jam) {
        alert('Mohon pilih jam!');
        return;
    }
    if (averageResult === '-') {
        alert('Mohon hitung rata-rata pencahayaan terlebih dahulu!');
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        if (!jsPDF) {
            alert('Library PDF belum dimuat. Silakan refresh halaman dan coba lagi.');
            return;
        }

        const doc = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4'
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 15;
        const contentWidth = pageWidth - (margin * 2);
        let y = margin;

        // === HEADER ===
        doc.setTextColor(24, 90, 157);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('HASIL PENGUKURAN PENCAHAYAAN', pageWidth / 2, y + 5, { align: 'center' });
        y += 12;

        // === INFO BOX ===
        const colW = contentWidth / 3;
        doc.setFillColor(240, 244, 248);
        // Tentukan tinggi info box berdasarkan jumlah baris lokasi
        const lokasiLineHeight = 3.5;
        
        // Wrap teks lokasi berdasarkan 3 kata per baris
        const wrapByWords = (text, wordsPerLine) => {
            const words = (text || '-').split(/\s+/);
            const lines = [];
            for (let i = 0; i < words.length; i += wordsPerLine) {
                lines.push(words.slice(i, i + wordsPerLine).join(' '));
            }
            return lines;
        };
        const lokasiLines = wrapByWords(lokasi, 3);
        const infoBoxHeight = 25 + Math.max(0, (lokasiLines.length - 1) * lokasiLineHeight);
        doc.rect(margin, y, contentWidth, infoBoxHeight, 'F');

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');

        const infoY = y + 5;

        // Row 1
        doc.setFont('helvetica', 'bold');
        doc.text('Lokasi:', margin + 3, infoY);
        doc.setFont('helvetica', 'normal');
        
        // Wrap teks lokasi ketika mencapai 3 kata
        lokasiLines.forEach((line, idx) => {
            const lineY = infoY + (idx * lokasiLineHeight);
            doc.text(line, margin + 23, lineY);
        });

        doc.setFont('helvetica', 'bold');
        doc.text('Tanggal:', margin + 3 + colW, infoY);
        doc.setFont('helvetica', 'normal');
        doc.text(tanggal || '-', margin + 23 + colW, infoY);

        doc.setFont('helvetica', 'bold');
        doc.text('Jam:', margin + 3 + colW * 2, infoY);
        doc.setFont('helvetica', 'normal');
        doc.text(jam || '-', margin + 23 + colW * 2, infoY);

        // Row 2 - offset disesuaikan dengan tinggi lokasi
        const infoRow1Height = lokasiLines.length * lokasiLineHeight;
        const infoY2 = infoY + 7 + Math.max(0, infoRow1Height - 3.5);
        
        doc.setFont('helvetica', 'bold');
        doc.text('Jumlah Titik:', margin + 3, infoY2);
        doc.setFont('helvetica', 'normal');
        doc.text(titikPengukuran + ' titik', margin + 23, infoY2);

        // Mode Desk/Panel info
        if (currentDeskPanelMode !== 'off') {
            doc.setFont('helvetica', 'bold');
            doc.text('Mode:', margin + 3 + colW, infoY2);
            doc.setFont('helvetica', 'normal');
            const modeText = currentDeskPanelMode === 'desk' ? 'Desk' : 'Panel';
            doc.text(modeText + ' (' + currentDeskPanelCount + ' unit)', margin + 23 + colW, infoY2);
        }

        y += infoBoxHeight + 5;

        // === DATA TABLE ===
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);

        // Hitung berapa banyak data titik regular yang ada
        let titikRegularCount = 0;
        for (let i = 1; i <= titikPengukuran; i++) {
            const luxInput = document.getElementById(`lux-${i}`);
            if (luxInput && luxInput.value !== '') {
                titikRegularCount++;
            }
        }

        // Hitung berapa banyak data desk/panel yang ada
        let deskPanelCount = 0;
        if (currentDeskPanelMode !== 'off') {
            const safeCount = Number.isFinite(currentDeskPanelCount) && currentDeskPanelCount > 0 ? currentDeskPanelCount : 1;
            for (let i = 1; i <= safeCount; i++) {
                if (deletedDeskPanelCards.has(i)) continue;

                for (const posKey of ['tl', 'tr', 'bl', 'br']) {
                    const el = document.getElementById(`lux-${currentDeskPanelMode}-${i}-${posKey}`);
                    if (el && el.value !== '') {
                        deskPanelCount++;
                    }
                }
            }
        }

        // === TABEL TITIK REGULAR ===
        if (titikRegularCount > 0) {
            // Tabel titik pengukuran
            doc.text('DATA PENGUKURAN TITIK', margin, y);
            y += 6;

            // Header tabel
            doc.setFillColor(24, 90, 157);
            doc.rect(margin, y, contentWidth, 7, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(8);
            doc.setFont('helvetica', 'bold');

            const colWidth = contentWidth / 3;
            doc.text('No.', margin + 2, y + 5);
            doc.text('Titik Pengukuran', margin + colWidth + 2, y + 5);
            doc.text('Level Lux (lux)', margin + colWidth * 2 + 2, y + 5);
            y += 7;

            // Data rows
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');

            let rowNum = 1;
            for (let i = 1; i <= titikPengukuran; i++) {
                const luxInput = document.getElementById(`lux-${i}`);
                if (luxInput && luxInput.value !== '') {
                    const luxValue = luxInput.value;

                    if (y + 6 > pageHeight - margin) {
                        doc.addPage();
                        y = margin;
                    }

                    doc.setDrawColor(200, 200, 200);
                    doc.rect(margin, y, contentWidth, 6);
                    doc.text(String(rowNum), margin + 2, y + 4);
                    doc.text('Titik ' + i, margin + colWidth + 2, y + 4);
                    doc.text(luxValue, margin + colWidth * 2 + 2, y + 4);
                    y += 6;
                    rowNum++;
                }
            }

            y += 5;
        }

        // === TABEL DESK/PANEL ===
        if (deskPanelCount > 0 && currentDeskPanelMode !== 'off') {
            const modeText = currentDeskPanelMode === 'desk' ? 'DESK' : 'PANEL';
            doc.text(`DATA PENGUKURAN ${modeText}`, margin, y);
            y += 6;

            // Header tabel
            doc.setFillColor(24, 90, 157);
            doc.rect(margin, y, contentWidth, 7, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(8);
            doc.setFont('helvetica', 'bold');

            const colWidth = contentWidth / 4;
            doc.text('No.', margin + 2, y + 5);
            doc.text(modeText, margin + colWidth + 2, y + 5);
            doc.text('Posisi', margin + colWidth * 2 + 2, y + 5);
            doc.text('Level Lux (lux)', margin + colWidth * 3 + 2, y + 5);
            y += 7;

            // Data rows
            doc.setTextColor(0, 0, 0);
            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');

            const posMap = {
                tl: 'Kiri Atas',
                tr: 'Kanan Atas',
                bl: 'Kiri Bawah',
                br: 'Kanan Bawah',
            };

            let rowNum = 1;
            const safeCount = Number.isFinite(currentDeskPanelCount) && currentDeskPanelCount > 0 ? currentDeskPanelCount : 1;
            for (let i = 1; i <= safeCount; i++) {
                if (deletedDeskPanelCards.has(i)) continue;

                for (const posKey of Object.keys(posMap)) {
                    const el = document.getElementById(`lux-${currentDeskPanelMode}-${i}-${posKey}`);
                    if (!el || el.value === '') continue;

                    if (y + 6 > pageHeight - margin) {
                        doc.addPage();
                        y = margin;
                    }

                    doc.setDrawColor(200, 200, 200);
                    doc.rect(margin, y, contentWidth, 6);
                    doc.text(String(rowNum), margin + 2, y + 4);
                    doc.text(`${modeText} ${i}`, margin + colWidth + 2, y + 4);
                    doc.text(posMap[posKey], margin + colWidth * 2 + 2, y + 4);
                    doc.text(el.value, margin + colWidth * 3 + 2, y + 4);
                    y += 6;
                    rowNum++;
                }
            }

            y += 5;
        }

        // === RATA-RATA HASIL ===
        const resultBoxHeight = 15;
        doc.setFillColor(232, 245, 233);
        doc.rect(margin, y, contentWidth, resultBoxHeight, 'F');

        doc.setFillColor(40, 167, 69);
        doc.rect(margin, y, 3, resultBoxHeight, 'F');

        doc.setTextColor(51, 51, 51);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text('RATA-RATA PENCAHAYAAN', margin + 5, y + 5);

        doc.setTextColor(40, 167, 69);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(averageResult + ' lux', margin + 5, y + 12);

        y += resultBoxHeight + 5;

        // === CATATAN ===
        const catatanInput = document.getElementById('catatanInput');
        const catatanText = catatanInput ? catatanInput.value.trim() : '';
        
        if (catatanText) {
            const noteBoxHeight = 15;
            doc.setFillColor(255, 243, 205);
            doc.rect(margin, y, contentWidth, noteBoxHeight, 'F');

            doc.setFillColor(255, 193, 7);
            doc.rect(margin, y, 3, noteBoxHeight, 'F');

            doc.setTextColor(133, 100, 4);
            doc.setFontSize(9);
            doc.setFont('helvetica', 'bold');
            doc.text('CATATAN:', margin + 5, y + 5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            const noteLines = doc.splitTextToSize(catatanText, contentWidth - 10);
            let noteY = y + 9;
            noteLines.forEach((line, index) => {
                if (index < 2) {
                    doc.text(line, margin + 5, noteY + (index * 4));
                }
            });

            y += noteBoxHeight + 5;
        }

        // === FOOTER ===
        doc.setTextColor(153, 153, 153);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        const now = new Date();
        doc.text('Dokumen ini dibuat secara otomatis oleh Sistem Pengukuran Pencahayaan', pageWidth / 2, pageHeight - 5, { align: 'center' });

        // Save PDF
        const namaFile = `Pencahayaan_${lokasi.replace(/\s+/g, '_')}_${tanggal}.pdf`;
        doc.save(namaFile);

    } catch (err) {
        console.error('Error generating PDF:', err);
        alert('Gagal membuat PDF: ' + err.message);
    }
}

// Fungsi untuk meminta konfirmasi sebelum reset
function confirmReset() {
    const confirmMsg = confirm('Apakah Anda yakin ingin mereset pengukuran? Data yang ada akan dihapus.');
    if (confirmMsg) {
        resetForm();
    }
}

// Fungsi untuk reset form dan memulai pengukuran baru
function resetForm() {
    // Reset input fields
    document.getElementById('lokasi').value = '';
    document.getElementById('averageResult').textContent = '-';

    // Reset tanggal dan jam ke sekarang
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('tanggal').value = today;

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('jam').value = hours + ':' + minutes;

    // Reset jumlah titik ke default (8)
    document.getElementById('titikPengukuran').value = '8';

    // Generate table baru
    generateTable();

    // Reset Desk/Panel
    if (currentDeskPanelMode !== 'off') {
        toggleDeskPanelMode();
    }
    maxDeskPanelCount = 1;
    deletedDeskPanelCards.clear();

    // Focus ke lokasi input
    document.getElementById('lokasi').focus();
}

// Initialize table on page load
document.addEventListener('DOMContentLoaded', function() {
    generateTable();

    // set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('tanggal').value = today;

    // set default time to current time
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('jam').value = hours + ':' + minutes;

    // hook events untuk desk/panel jika ada
    maxDeskPanelCount = 1;
    deletedDeskPanelCards.clear();
    hookDeskPanelInputEvents();
});


