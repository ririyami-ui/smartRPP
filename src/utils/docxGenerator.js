// src/utils/docxGenerator.js
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, BorderStyle, VerticalAlign, convertInchesToTwip } from 'docx';

// Helper function to parse markdown-like bold syntax
const createStyledText = (text) => {
    if (!text) return [];
    const parts = text.split(/(\**.*?\**)/g).filter(part => part);
    return parts.map((part) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return new TextRun({ text: part.slice(2, -2), bold: true });
        }
        return new TextRun(part);
    });
};

const createStyledParagraph = (text, alignment = AlignmentType.JUSTIFIED) => new Paragraph({ children: createStyledText(text), alignment });

// Helper function to create a standard table row
const createTableRow = (label, content) => {
    const children = Array.isArray(content)
        ? content.map(item => new Paragraph({ text: item, bullet: { level: 0 }, alignment: AlignmentType.JUSTIFIED }))
        : [createStyledParagraph(content)];

    return new TableRow({
        children: [
            new TableCell({ children: [createStyledParagraph(label, AlignmentType.LEFT)] }),
            new TableCell({ children }),
        ],
    });
};

const sectionSeparator = new Paragraph({
    style: "Normal",
    border: {
      bottom: {
        color: "auto",
        space: 1,
        style: "single",
        size: 6,
      },
    },
    spacing: {
      after: 200,
      before: 200,
    },
  });

export const generateRppDoc = async (rppData) => {
  const { formInput, generatedContent } = rppData;
  const { sekolah, namaGuru, mataPelajaran, bahasaDaerah, kelas, elemen, jumlahPertemuanJP, jumlahTatapMuka, totalDurasi, pesertaDidik, materiPelajaran, dimensiProfilLulusan } = formInput;
  const { desainPembelajaranAI, pengalamanBelajarAI, asesmenPembelajaranAI, rubrikPenilaianAI, lkpdAI, materiPembelajaranAI, glosariumAI, daftarPustakaAI } = generatedContent;

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: "default-numbering",
          levels: [
            {
              level: 0,
              format: "decimal",
              text: "%1.",
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
    styles: {
        paragraphStyles: [
        {
            id: "Normal",
            name: "Normal",
            basedOn: "Normal",
            next: "Normal",
            quickFormat: true,
            run: { size: "24" },
            paragraph: {
                alignment: AlignmentType.JUSTIFIED,
                spacing: { after: 100 },
            }
        },
        {
          id: "heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: {
            size: 32, // 16pt
            bold: true,
            color: "8E44AD",
          },
          paragraph: {
            spacing: { after: 200 },
            alignment: AlignmentType.CENTER,
          },
        },
        {
          id: "heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: {
            size: 28, // 14pt
            bold: true,
            color: "9B59B6",
          },
          paragraph: {
            spacing: { after: 100, before: 200 },
            alignment: AlignmentType.LEFT,
          },
        },
      ],
    },
    sections: [{
      properties: {
        page: {
            margin: {
                top: convertInchesToTwip(1.18), // 3cm
                right: convertInchesToTwip(1.18), // 3cm
                bottom: convertInchesToTwip(1.18), // 3cm
                left: convertInchesToTwip(1.57), // 4cm
            },
        },
      },
      children: [
        new Paragraph({ text: 'RENCANA PELAKSANAAN PEMBELAJARAN', style: "heading1" }),
        new Paragraph({ text: 'PENDEKATAN DEEP LEARNING', style: "heading1" }),
        sectionSeparator,

        new Paragraph({ text: 'Identifikasi', style: "heading2" }),
        new Table({
          rows: [
            createTableRow("Sekolah", sekolah),
            createTableRow("Nama Guru", namaGuru),
            createTableRow("Mata Pelajaran", `${mataPelajaran}${mataPelajaran === 'Bahasa Daerah' && bahasaDaerah ? ` (${bahasaDaerah})` : ''}`),
            createTableRow("Kelas (Fase D)", kelas),
            createTableRow("Elemen", elemen),
            createTableRow("Jumlah Pertemuan", `${jumlahPertemuanJP} (${jumlahTatapMuka} Tatap Muka)`),
            createTableRow("Total Durasi", `${totalDurasi} menit`),
            createTableRow("Peserta Didik", pesertaDidik),
            createTableRow("Materi Pelajaran", materiPelajaran),
            createTableRow("Dimensi Profil Lulusan", dimensiProfilLulusan.join(', ')),
          ],
          width: { size: 100, type: WidthType.PERCENTAGE },
        }),
        sectionSeparator,

        new Paragraph({ text: 'Desain Pembelajaran', style: "heading2" }),
        desainPembelajaranAI ? new Table({
          rows: [
            createTableRow("Capaian Pembelajaran", desainPembelajaranAI.capaianPembelajaran),
            createTableRow("Lintas Disiplin Ilmu", desainPembelajaranAI.lintasDisiplinIlmu),
            createTableRow("Tujuan Pembelajaran", desainPembelajaranAI.tujuanPembelajaran),
            createTableRow("Praktik Pedagogik", desainPembelajaranAI.praktikPedagogis),
            createTableRow("Kemitraan Pembelajaran", desainPembelajaranAI.kemitraanPembelajaran),
            createTableRow("Lingkungan Pembelajaran", desainPembelajaranAI.lingkunganPembelajaran),
            createTableRow("Pemanfaatan Digital", desainPembelajaranAI.pemanfaatanDigital),
          ],
          width: { size: 100, type: WidthType.PERCENTAGE },
        }) : createStyledParagraph("Data Desain Pembelajaran belum tersedia."),
        sectionSeparator,

        new Paragraph({ text: 'Pengalaman Belajar', style: "heading2" }),
        ...(pengalamanBelajarAI && pengalamanBelajarAI.length > 0 ? pengalamanBelajarAI.flatMap((pengalaman, index) => [
            new Paragraph({ text: `Pertemuan ${index + 1}`, style: "heading2" }),
            new Paragraph({ text: `AWAL (Alokasi: ${pengalaman.awal.alokasi})`, bullet: { level: 0 } }),
            createStyledParagraph(pengalaman.awal.deskripsi),
            new Paragraph({ text: `INTI (Alokasi: ${pengalaman.inti.alokasi})`, bullet: { level: 0 } }),
            new Paragraph({
                children: [ new TextRun({ text: `Memahami (${pengalaman.inti.memahami.prinsip.join(', ')})`, bold: true }) ],
                numbering: { reference: "default-numbering", level: 0 }
            }),
            createStyledParagraph(pengalaman.inti.memahami.deskripsi),
            new Paragraph({
                children: [ new TextRun({ text: `Mengaplikasi (${pengalaman.inti.mengaplikasi.prinsip.join(', ')})`, bold: true }) ],
                numbering: { reference: "default-numbering", level: 0 }
            }),
            createStyledParagraph(pengalaman.inti.mengaplikasi.deskripsi),
            new Paragraph({
                children: [ new TextRun({ text: `Merefleksi (${pengalaman.inti.merefleksi.prinsip.join(', ')})`, bold: true }) ],
                numbering: { reference: "default-numbering", level: 0 }
            }),
            createStyledParagraph(pengalaman.inti.merefleksi.deskripsi),
            new Paragraph({ text: `PENUTUP (Alokasi: ${pengalaman.penutup.alokasi})`, bullet: { level: 0 } }),
            createStyledParagraph(pengalaman.penutup.deskripsi),
        ]) : [createStyledParagraph("Data Pengalaman Belajar belum tersedia.")]),
        sectionSeparator,

        new Paragraph({ text: 'Asesmen Pembelajaran', style: "heading2" }),
        asesmenPembelajaranAI ? new Table({
          rows: [
            createTableRow("Asesmen Awal", asesmenPembelajaranAI.asesmenAwal),
            createTableRow("Asesmen Proses", asesmenPembelajaranAI.asesmenProses),
            createTableRow("Asesmen Akhir", asesmenPembelajaranAI.asesmenAkhir),
          ],
          width: { size: 100, type: WidthType.PERCENTAGE },
        }) : createStyledParagraph("Data Asesmen Pembelajaran belum tersedia."),
        sectionSeparator,

        new Paragraph({ text: 'Lampiran', style: "heading1" }),
        sectionSeparator,

        new Paragraph({ text: 'Rubrik Penilaian', style: "heading2" }),
        ...(rubrikPenilaianAI ? Object.entries(rubrikPenilaianAI).flatMap(([aspek, data]) => {
          if (!data || !data.rubrik) return [];
          const children = [];
          children.push(new Paragraph({ text: `Aspek ${aspek.charAt(0).toUpperCase() + aspek.slice(1)}`, style: "heading2" }));
          
          data.rubrik.forEach((rubrik, index) => {
            children.push(createStyledParagraph(`Indikator ${index + 1}: ${rubrik.indikator}`));
            children.push(new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [createStyledParagraph("Skor", AlignmentType.CENTER)] }),
                    new TableCell({ children: [createStyledParagraph("Deskripsi", AlignmentType.CENTER)] }),
                  ],
                }),
                ...rubrik.kriteria.map(k => new TableRow({
                  children: [
                    new TableCell({ children: [createStyledParagraph(String(k.skor), AlignmentType.CENTER)] }),
                    new TableCell({ children: [createStyledParagraph(k.deskripsi)] }),
                  ],
                })),
              ],
              width: { size: 100, type: WidthType.PERCENTAGE },
            }));
          });

          if (data.rumusPenilaian) {
            children.push(createStyledParagraph(`Rumus Penilaian: ${data.rumusPenilaian}`));
          }
          
          return children;
        }) : [createStyledParagraph("Data Rubrik Penilaian belum tersedia.")]),
        sectionSeparator,

        new Paragraph({ text: 'Lembar Kerja Peserta Didik (LKPD)', style: "heading2" }),
        lkpdAI && lkpdAI.tujuan ? createStyledParagraph(`Tujuan: ${lkpdAI.tujuan}`) : new Paragraph({}),
        ...(lkpdAI && lkpdAI.kegiatan ? lkpdAI.kegiatan.flatMap((kegiatan, index) => [
            new Paragraph({ text: `${index + 1}. ${kegiatan.judul} (${kegiatan.jenis})`, style: "heading2" }),
            createStyledParagraph(`"${kegiatan.cerita}"`),
            createStyledParagraph(`Tantangan: ${kegiatan.tantangan}`),
            new Paragraph({ text: "Langkah-langkah:", bullet: { level: 0 } }),
            ...kegiatan.langkah.map(langkah => new Paragraph({ text: langkah, bullet: { level: 1 } })),
            new Paragraph({ text: "Pertanyaan Reflektif:", bullet: { level: 0 } }),
            ...kegiatan.pertanyaanReflektif.map(pertanyaan => new Paragraph({ text: pertanyaan, bullet: { level: 1 } })),
        ]) : [createStyledParagraph("Data LKPD belum tersedia.")]),
        sectionSeparator,

        new Paragraph({ text: 'Materi Pembelajaran', style: "heading2" }),
        ...(materiPembelajaranAI ? (() => {
            const elements = [];
            const lines = materiPembelajaranAI.split('\n');
            let listLevel = 0;

            lines.forEach(line => {
                if (line.startsWith('### ')) {
                    elements.push(new Paragraph({ children: createStyledText(line.substring(4)), style: "heading2" }));
                } else if (line.startsWith('## ')) {
                    elements.push(new Paragraph({ children: createStyledText(line.substring(3)), style: "heading1" }));
                } else if (line.match(/^\s*\d+\.\s/)) {
                    elements.push(new Paragraph({ children: createStyledText(line.replace(/^\s*\d+\.\s/, '')), numbering: { reference: "default-numbering", level: 0 } }));
                } else if (line.startsWith('* ')) {
                    elements.push(new Paragraph({ children: createStyledText(line.substring(2)), bullet: { level: 0 } }));
                } else {
                    if (line.trim() !== '') {
                        elements.push(createStyledParagraph(line));
                    }
                }
            });
            return elements;
        })() : [createStyledParagraph("Data Materi Pembelajaran belum tersedia.")]),
        sectionSeparator,

        new Paragraph({ text: 'Glosarium', style: "heading2" }),
        ...(glosariumAI && glosariumAI.length > 0 ? glosariumAI.map(item => (
          createStyledParagraph(`${item.istilah}: ${item.definisi}`)
        )) : [createStyledParagraph("Data Glosarium belum tersedia.")]),
        sectionSeparator,

        new Paragraph({ text: 'Daftar Pustaka', style: "heading2" }),
        ...(daftarPustakaAI ? daftarPustakaAI.split('\n').filter(line => line.trim() !== '').map(line => {
          if (line.startsWith('* ')) {
            return new Paragraph({ children: createStyledText(line.substring(2)), bullet: { level: 0 } });
          } else {
            return createStyledParagraph(line);
          }
        }) : [createStyledParagraph("Data Daftar Pustaka belum tersedia.")]),

        new Paragraph({
          children: [
            new TextRun({ text: 'Created By: Ririyami, S.Kom (Guru SMP Negeri 7 Bondowoso)', italics: true, size: 20 }),
          ],
          alignment: AlignmentType.CENTER,
          spacing: { before: 400 },
        }),
      ],
    }],
  });

  return Packer.toBlob(doc);
};