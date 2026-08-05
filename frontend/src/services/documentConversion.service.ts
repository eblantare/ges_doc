// frontend/src/services/documentConversion.service.ts

import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc =
    `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

// 🔥 Limite pratique de hauteur de canvas côté navigateur. La vraie limite dure est celle
// de Safari/WebKit : ~32767px par axe (Chrome/Firefox tolèrent bien plus). On se garde une
// marge de sécurité sous cette limite plutôt que les 16000px précédents, qui coupaient déjà
// la fin de documents de plus d'une dizaine de pages A4 (à l'échelle 1.5 utilisée pour le
// rendu PDF, 16000px ≈ seulement 10-11 pages).
const MAX_CANVAS_HEIGHT = 30000;

export const documentConversionService = {

    // ✅ Télécharger le fichier depuis l'URL puis convertir
    async convertFromUrl(url: string): Promise<string> {
        const response = await fetch(url, { credentials: 'include' });
        if (!response.ok) {
            throw new Error(`Impossible de télécharger le fichier (${response.status})`);
        }
        const blob = await response.blob();
        const filename = url.split('/').pop() || 'document';
        const file = new File([blob], filename, { type: blob.type });
        return this.convertToImage(file);
    },

    async convertToImage(file: File): Promise<string> {
        const extension = file.name.split('.').pop()?.toLowerCase() || '';
        const officeExtensions = ['docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt'];

        try {
            if (extension === 'pdf') {
                return await this.convertPdfToImage(file);
            }

            if (officeExtensions.includes(extension)) {
                try {
                    const pdfFile = await this.convertOfficeToPdfViaBackend(file);
                    return await this.convertPdfToImage(pdfFile);
                } catch (backendError) {
                    console.warn('⚠️ Conversion serveur indisponible, repli sur le rendu approximatif côté client:', backendError);
                    switch (extension) {
                        case 'docx':
                        case 'doc':  return await this.convertDocxToImage(file);
                        case 'xlsx':
                        case 'xls':  return await this.convertXlsxToImage(file);
                        case 'pptx':
                        case 'ppt':  return await this.convertPptxToImage(file);
                    }
                }
            }

            switch (extension) {
                case 'png':
                case 'jpg':
                case 'jpeg':
                case 'gif':
                case 'bmp':
                case 'webp':  return await this.convertImageToBase64(file);
                default:      throw new Error(`Format ${extension} non supporté`);
            }
        } catch (error) {
            console.error('Erreur conversion:', error);
            throw error;
        }
    },

    // 🔥 NOUVEAU : retourne un tableau d'images, une par page, au lieu de fusionner tout le
    // document en un seul canvas géant. Élimine complètement la limite de hauteur de canvas
    // (chaque page individuelle reste petite, quel que soit le nombre total de pages) et
    // permet un export PDF final en vraies pages multiples plutôt qu'une image découpée.
    async convertToPageImages(file: File): Promise<string[]> {
        const extension = file.name.split('.').pop()?.toLowerCase() || '';
        const officeExtensions = ['docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt'];

        try {
            if (extension === 'pdf') {
                return await this.convertPdfToPageImages(file);
            }

            if (officeExtensions.includes(extension)) {
                try {
                    const pdfFile = await this.convertOfficeToPdfViaBackend(file);
                    return await this.convertPdfToPageImages(pdfFile);
                } catch (backendError) {
                    console.warn('⚠️ Conversion serveur indisponible, repli sur le rendu approximatif côté client:', backendError);
                    switch (extension) {
                        case 'docx':
                        case 'doc':  return [await this.convertDocxToImage(file)];
                        case 'xlsx':
                        case 'xls':  return [await this.convertXlsxToImage(file)];
                        case 'pptx':
                        case 'ppt':  return [await this.convertPptxToImage(file)];
                    }
                }
            }

            switch (extension) {
                case 'png':
                case 'jpg':
                case 'jpeg':
                case 'gif':
                case 'bmp':
                case 'webp':  return [await this.convertImageToBase64(file)];
                default:      throw new Error(`Format ${extension} non supporté`);
            }
        } catch (error) {
            console.error('Erreur conversion:', error);
            throw error;
        }

        return [];
    },

    // Une image PNG indépendante par page — aucune limite de hauteur possible puisqu'on ne
    // fusionne plus rien : chaque page reste à sa taille native (quelques milliers de px max).
    async convertPdfToPageImages(file: File): Promise<string[]> {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const scale = 1.5;

        const images: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const context = canvas.getContext('2d')!;
            await page.render({ canvasContext: context, viewport }).promise;
            images.push(canvas.toDataURL('image/png'));
        }
        return images;
    },

    async convertOfficeToPdfViaBackend(file: File): Promise<File> {
        const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_BASE_URL}/api/documents/convert-to-pdf`, {
            method: 'POST',
            credentials: 'include',
            body: formData
        });

        if (!response.ok) {
            let detail = '';
            try {
                detail = await response.text();
            } catch {
                // ignore
            }
            throw new Error(`Conversion PDF serveur échouée (${response.status})${detail ? ` — ${detail}` : ''}`);
        }

        const blob = await response.blob();
        const pdfName = file.name.replace(/\.\w+$/, '.pdf');
        return new File([blob], pdfName, { type: 'application/pdf' });
    },

    // ================== PDF : TOUTES les pages, empilées verticalement ==================
    async convertPdfToImage(file: File): Promise<string> {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const scale = 1.5;
        const gap = 16;

        const pageCanvases: HTMLCanvasElement[] = [];
        let totalHeight = 0;
        let maxWidth = 0;

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const context = canvas.getContext('2d')!;
            await page.render({ canvasContext: context, viewport }).promise;
            pageCanvases.push(canvas);
            totalHeight += viewport.height + gap;
            maxWidth = Math.max(maxWidth, viewport.width);
        }

        const clampedHeight = Math.min(totalHeight, MAX_CANVAS_HEIGHT);
        const truncated = clampedHeight < totalHeight;

        const merged = document.createElement('canvas');
        merged.width = maxWidth;
        merged.height = clampedHeight;
        const ctx = merged.getContext('2d')!;
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(0, 0, maxWidth, clampedHeight);

        let y = 0;
        for (const c of pageCanvases) {
            if (y + c.height > clampedHeight) break;
            ctx.drawImage(c, 0, y);
            y += c.height + gap;
        }

        if (truncated) {
            ctx.fillStyle = 'rgba(220,38,38,0.92)';
            ctx.fillRect(0, clampedHeight - 40, maxWidth, 40);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 15px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️ Document tronqué (trop de pages) — téléchargez le fichier original pour la version complète', maxWidth / 2, clampedHeight - 15);
        }

        return merged.toDataURL('image/png');
    },

    // ================== DOCX : texte complet, hauteur de canvas dynamique ==================
    async convertDocxToImage(file: File): Promise<string> {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });

        const holder = document.createElement('div');
        holder.style.cssText = 'position:fixed;top:-99999px;left:-99999px;width:740px;';
        holder.innerHTML = result.value;
        document.body.appendChild(holder);
        const text = holder.innerText || '';
        document.body.removeChild(holder);

        const canvasWidth = 800;
        const marginX = 30;
        const usableWidth = canvasWidth - marginX * 2;
        const lineHeight = 18;
        const headerHeight = 50;
        const topPadding = 70;
        const bottomPadding = 30;

        const measureCanvas = document.createElement('canvas');
        const measureCtx = measureCanvas.getContext('2d')!;
        measureCtx.font = '13px Arial';

        const rawLines = text.split('\n').filter(l => l.trim().length > 0);
        const wrappedLines: string[] = [];
        for (const line of rawLines) {
            wrappedLines.push(...this.wrapText(measureCtx, line.trim(), usableWidth));
        }

        const contentHeight = wrappedLines.length * lineHeight;
        const totalHeight = Math.min(
            Math.max(headerHeight + topPadding + contentHeight + bottomPadding, 400),
            MAX_CANVAS_HEIGHT
        );
        const truncated = (headerHeight + topPadding + contentHeight + bottomPadding) > MAX_CANVAS_HEIGHT;

        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = totalHeight;
        const ctx = canvas.getContext('2d')!;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasWidth, totalHeight);

        ctx.fillStyle = '#2563eb';
        ctx.fillRect(0, 0, canvasWidth, headerHeight);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('📝 Document Word', canvasWidth / 2, 33);

        ctx.fillStyle = '#1f2937';
        ctx.font = '13px Arial';
        ctx.textAlign = 'left';
        let y = topPadding;
        for (const line of wrappedLines) {
            if (y > totalHeight - bottomPadding) break;
            ctx.fillText(line, marginX, y);
            y += lineHeight;
        }

        if (truncated) {
            ctx.fillStyle = 'rgba(220,38,38,0.92)';
            ctx.fillRect(0, totalHeight - 32, canvasWidth, 32);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️ Contenu tronqué — téléchargez le fichier pour la version complète', canvasWidth / 2, totalHeight - 12);
        }

        return canvas.toDataURL('image/png');
    },

    // ================== XLSX : toutes les lignes/colonnes, toutes les feuilles ==================
    async convertXlsxToImage(file: File): Promise<string> {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });

        const canvasWidth = 1000;
        const cellHeight = 28;
        const sheetTitleHeight = 34;
        const sheetGap = 24;
        const headerHeight = 50;
        const marginX = 20;

        type SheetData = { name: string; rows: string[][] };
        const sheets: SheetData[] = workbook.SheetNames.map(name => ({
            name,
            rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1 }) as string[][]
        }));

        let totalHeight = headerHeight;
        for (const sheet of sheets) {
            totalHeight += sheetTitleHeight + sheet.rows.length * cellHeight + sheetGap;
        }
        const clampedHeight = Math.min(Math.max(totalHeight, 300), MAX_CANVAS_HEIGHT);
        const truncated = clampedHeight < totalHeight;

        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = clampedHeight;
        const ctx = canvas.getContext('2d')!;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasWidth, clampedHeight);

        ctx.fillStyle = '#059669';
        ctx.fillRect(0, 0, canvasWidth, headerHeight);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`📊 ${file.name}`, canvasWidth / 2, 33);

        let y = headerHeight + 10;

        outer:
            for (const sheet of sheets) {
                if (y + sheetTitleHeight > clampedHeight) break;

                ctx.fillStyle = '#111827';
                ctx.font = 'bold 14px Arial';
                ctx.textAlign = 'left';
                ctx.fillText(`📄 ${sheet.name}`, marginX, y + 20);
                y += sheetTitleHeight;

                const cols = Math.max(1, ...sheet.rows.map(r => r.length));
                const cellW = Math.floor((canvasWidth - marginX * 2) / Math.max(cols, 1));

                for (let i = 0; i < sheet.rows.length; i++) {
                    if (y + cellHeight > clampedHeight) break outer;
                    const row = sheet.rows[i] || [];
                    for (let j = 0; j < cols; j++) {
                        const x = marginX + j * cellW;

                        ctx.fillStyle = i === 0 ? '#dbeafe' : (i % 2 === 0 ? '#f9fafb' : '#ffffff');
                        ctx.fillRect(x, y, cellW, cellHeight);

                        ctx.strokeStyle = '#d1d5db';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(x, y, cellW, cellHeight);

                        const val = String(row[j] ?? '');
                        ctx.fillStyle = i === 0 ? '#1e40af' : '#111827';
                        ctx.font = i === 0 ? 'bold 12px Arial' : '12px Arial';
                        ctx.textAlign = 'left';
                        const maxLen = Math.floor(cellW / 7);
                        ctx.fillText(val.length > maxLen ? val.slice(0, maxLen - 1) + '…' : val, x + 5, y + 19);
                    }
                    y += cellHeight;
                }
                y += sheetGap;
            }

        if (truncated) {
            ctx.fillStyle = 'rgba(220,38,38,0.92)';
            ctx.fillRect(0, clampedHeight - 32, canvasWidth, 32);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️ Feuilles/lignes tronquées — téléchargez le fichier pour la version complète', canvasWidth / 2, clampedHeight - 12);
        }

        return canvas.toDataURL('image/png');
    },

    // ================== PPTX : extraction réelle du texte de chaque diapositive via JSZip ==================
    async convertPptxToImage(file: File): Promise<string> {
        try {
            const zip = await JSZip.loadAsync(await file.arrayBuffer());

            const slideFiles = Object.keys(zip.files)
                .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
                .sort((a, b) => {
                    const na = parseInt(a.match(/\d+/)![0], 10);
                    const nb = parseInt(b.match(/\d+/)![0], 10);
                    return na - nb;
                });

            if (slideFiles.length === 0) {
                return this.createFallbackCanvas('PPTX', '📑');
            }

            const slidesText: string[][] = [];
            for (const path of slideFiles) {
                const xml = await zip.file(path)!.async('text');
                const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(m =>
                    m[1]
                        .replace(/&amp;/g, '&')
                        .replace(/&lt;/g, '<')
                        .replace(/&gt;/g, '>')
                        .replace(/&quot;/g, '"')
                        .replace(/&apos;/g, "'")
                );
                slidesText.push(texts);
            }

            const slideW = 800;
            const slideH = 450;
            const gap = 20;
            const headerH = 50;
            const marginX = 30;

            const totalHeightNeeded = headerH + slidesText.length * (slideH + gap);
            const clampedHeight = Math.min(totalHeightNeeded, MAX_CANVAS_HEIGHT);
            const truncated = clampedHeight < totalHeightNeeded;

            const canvas = document.createElement('canvas');
            canvas.width = slideW;
            canvas.height = clampedHeight;
            const ctx = canvas.getContext('2d')!;

            ctx.fillStyle = '#f3f4f6';
            ctx.fillRect(0, 0, slideW, clampedHeight);

            ctx.fillStyle = '#7c3aed';
            ctx.fillRect(0, 0, slideW, headerH);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 18px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`📑 ${file.name}`, slideW / 2, 33);

            let y = headerH + gap;

            for (let idx = 0; idx < slidesText.length; idx++) {
                if (y + slideH > clampedHeight) break;
                const lines = slidesText[idx];

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(marginX, y, slideW - marginX * 2, slideH);
                ctx.strokeStyle = '#d1d5db';
                ctx.lineWidth = 1;
                ctx.strokeRect(marginX, y, slideW - marginX * 2, slideH);

                ctx.fillStyle = '#9ca3af';
                ctx.font = '11px Arial';
                ctx.textAlign = 'right';
                ctx.fillText(`Diapositive ${idx + 1} / ${slidesText.length}`, slideW - marginX - 10, y + 20);

                ctx.fillStyle = '#111827';
                ctx.font = '14px Arial';
                ctx.textAlign = 'left';
                let ty = y + 50;
                for (const line of lines) {
                    if (!line.trim()) continue;
                    const wrapped = this.wrapText(ctx, line.trim(), slideW - marginX * 2 - 40);
                    for (const wl of wrapped) {
                        if (ty > y + slideH - 20) break;
                        ctx.fillText(wl, marginX + 20, ty);
                        ty += 20;
                    }
                }
                if (lines.filter(l => l.trim()).length === 0) {
                    ctx.fillStyle = '#9ca3af';
                    ctx.font = 'italic 13px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText('(diapositive sans texte extractible — images/graphiques)', slideW / 2, y + slideH / 2);
                }

                y += slideH + gap;
            }

            if (truncated) {
                ctx.fillStyle = 'rgba(220,38,38,0.92)';
                ctx.fillRect(0, clampedHeight - 40, slideW, 40);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 15px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('⚠️ Diapositives tronquées — téléchargez le fichier pour la version complète', slideW / 2, clampedHeight - 15);
            }

            return canvas.toDataURL('image/png');
        } catch (error) {
            console.error('Erreur conversion PPTX:', error);
            return this.createFallbackCanvas('PPTX', '📑');
        }
    },

    async convertImageToBase64(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target?.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    createFallbackCanvas(ext: string, icon: string): string {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 600;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 800, 600);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(0, 0, 800, 60);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${icon} Document ${ext}`, 400, 42);
        ctx.font = '90px Arial';
        ctx.fillStyle = '#e5e7eb';
        ctx.fillText(icon, 400, 380);
        ctx.fillStyle = '#f59e0b';
        ctx.font = '14px Arial';
        ctx.fillText('Ajoutez une signature ou un cachet', 400, 490);
        return canvas.toDataURL('image/png');
    },

    formatFileSize(size: number): string {
        if (size < 1024) return size + ' octets';
        if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
        return (size / (1024 * 1024)).toFixed(1) + ' MB';
    },

    wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
        const words = text.split(' ');
        const lines: string[] = [];
        let currentLine = '';
        for (const word of words) {
            const testLine = currentLine + word + ' ';
            if (ctx.measureText(testLine).width > maxWidth && currentLine.length > 0) {
                lines.push(currentLine.trim());
                currentLine = word + ' ';
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) lines.push(currentLine.trim());
        return lines;
    }
};
