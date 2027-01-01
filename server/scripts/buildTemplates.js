const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, ImageRun, Header, Footer,
  VerticalAlign, ShadingType
} = require('../node_modules/docx');

const templatesDir = path.resolve(__dirname, '../templates');
const assetsDir = path.join(templatesDir, 'assets');

function loadImage(filename) {
  const fullPath = path.join(assetsDir, filename);
  return fs.existsSync(fullPath) ? fs.readFileSync(fullPath) : null;
}

const logoGobierno = loadImage('logo_gobierno.jpg');
const piePagina = loadImage('pie_pagina.png');
const escudoQuindio = loadImage('escudo_quindio.png');

const thinBorder = { style: BorderStyle.SINGLE, size: 6, color: '1F2937' };
const cellBorders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

function txt(text, opts = {}) {
  return new TextRun({
    text,
    font: 'Arial',
    size: opts.size || 20,
    bold: Boolean(opts.bold),
    color: opts.color || '111827'
  });
}

function p(runs, opts = {}) {
  return new Paragraph({
    children: Array.isArray(runs) ? runs : [txt(runs, opts)],
    alignment: opts.align || AlignmentType.LEFT,
    spacing: { before: opts.before || 60, after: opts.after || 60 }
  });
}

function buildFooter() {
  if (piePagina) {
    return new Footer({
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: piePagina,
              transformation: { width: 620, height: 68 }
            })
          ]
        })
      ]
    });
  }
  return new Footer({
    children: [
      p([
        txt('Calle 20 # 13 - 22, Armenia Quindío Colombia - PBX +57 606 7359919 - CP 630001 | quindio.gov.co', { size: 16, color: '4B5563' })
      ], { align: AlignmentType.CENTER })
    ]
  });
}

function buildMembreteHeader() {
  if (logoGobierno) {
    return new Header({
      children: [
        new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [
            new ImageRun({
              data: logoGobierno,
              transformation: { width: 220, height: 55 }
            })
          ]
        })
      ]
    });
  }
  return new Header({
    children: [p([txt('GOBIERNO DEL QUINDÍO', { bold: true, size: 24, color: '1F2937' })])]
  });
}

function buildControlHeaderTable(tituloFormato, codigo, version, fechaAprob) {
  const logoCellChildren = escudoQuindio
    ? [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new ImageRun({ data: escudoQuindio, transformation: { width: 62, height: 62 } })]
      })]
    : [p([txt('QUINDÍO', { bold: true })], { align: AlignmentType.CENTER })];

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 22, type: WidthType.PERCENTAGE },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: logoCellChildren
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              p([txt('FORMATO', { bold: true, size: 20 })], { align: AlignmentType.CENTER, after: 80 }),
              p([txt(tituloFormato, { bold: true, size: 24 })], { align: AlignmentType.CENTER, before: 80 })
            ]
          }),
          new TableCell({
            width: { size: 28, type: WidthType.PERCENTAGE },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              p([txt(`Código: ${codigo}`, { bold: true, size: 18 })], { after: 30 }),
              p([txt(`Versión: ${version}`, { size: 18 })], { after: 30 }),
              p([txt(`Fecha: ${fechaAprob}`, { size: 18 })], { after: 30 }),
              p([txt('Página 1 de 1', { bold: true, size: 18 })], { after: 0 })
            ]
          })
        ]
      })
    ]
  });
}

// 1. F-CIG-04_Asistencia.docx
async function generateAsistencia() {
  const headers = ['NOMBRE', 'CEDULA', 'ENTIDAD', 'CARGO', 'TELEFONO', 'CORREO', 'FIRMA'];
  const widths = [20, 12, 16, 16, 11, 15, 10];

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => new TableCell({
      width: { size: widths[i], type: WidthType.PERCENTAGE },
      borders: cellBorders,
      shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
      verticalAlign: VerticalAlign.CENTER,
      children: [p([txt(h, { bold: true, size: 17 })], { align: AlignmentType.CENTER })]
    }))
  });

  const loopRow = new TableRow({
    children: [
      '{#asistentes}{nombres}',
      '{cedula}',
      '{entidad}',
      '{cargo}',
      '{telefono}',
      '{correo}',
      '{/asistentes}'
    ].map((tag, i) => new TableCell({
      width: { size: widths[i], type: WidthType.PERCENTAGE },
      borders: cellBorders,
      verticalAlign: VerticalAlign.CENTER,
      children: [p([txt(tag, { size: 17 })], { align: i === 1 || i === 4 ? AlignmentType.CENTER : AlignmentType.LEFT })]
    }))
  });

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          size: { orientation: 'landscape' },
          margin: { top: 720, bottom: 720, left: 720, right: 720 }
        }
      },
      footers: { default: buildFooter() },
      children: [
        buildControlHeaderTable('Control de asistencia', 'F-CIG-04', '04', '18/12/2012'),
        p([txt('LISTA DE ASISTENCIA', { bold: true, size: 22 })], { align: AlignmentType.CENTER, before: 180, after: 100 }),
        p([txt('DEPENDENCIA: ', { bold: true }), txt('{dependencia}')], { after: 40 }),
        p([txt('FECHA Y HORA: ', { bold: true }), txt('{fecha} - {hora}')], { after: 40 }),
        p([txt('TEMA: ', { bold: true }), txt('{tema}')], { after: 160 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, loopRow]
        })
      ]
    }]
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(templatesDir, 'F-CIG-04_Asistencia.docx'), buf);
}

// 2. F-CIG-03_Acta.docx
async function generateActa() {
  const doc = new Document({
    sections: [{
      properties: {
        page: { margin: { top: 850, bottom: 950, left: 950, right: 950 } }
      },
      footers: { default: buildFooter() },
      children: [
        buildControlHeaderTable('Acta de Reunión', 'F-CIG-03', '04', '18/12/2012'),
        p([txt('ACTA No. {acta_no}', { bold: true, size: 22 })], { align: AlignmentType.CENTER, before: 180, after: 120 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({ borders: cellBorders, width: { size: 50, type: WidthType.PERCENTAGE }, children: [p([txt('FECHA: ', { bold: true }), txt('{fecha}')])] }),
                new TableCell({ borders: cellBorders, width: { size: 50, type: WidthType.PERCENTAGE }, children: [p([txt('HORARIO: ', { bold: true }), txt('{hora_inicio} a {hora_fin}')])] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ borders: cellBorders, columnSpan: 2, children: [p([txt('LUGAR: ', { bold: true }), txt('{lugar}')])] })
              ]
            }),
            new TableRow({
              children: [
                new TableCell({ borders: cellBorders, columnSpan: 2, children: [p([txt('OBJETIVO: ', { bold: true }), txt('{objetivo}')])] })
              ]
            })
          ]
        }),
        p([txt('1. ORDEN DEL DÍA', { bold: true, size: 20 })], { before: 180, after: 60 }),
        p([txt('{#orden_dia}• {tema}{/orden_dia}')]),
        p([txt('2. DESARROLLO DE LA REUNIÓN', { bold: true, size: 20 })], { before: 140, after: 60 }),
        p([txt('{desarrollo}')]),
        p([txt('3. CONCLUSIONES', { bold: true, size: 20 })], { before: 140, after: 60 }),
        p([txt('{conclusiones}')]),
        p([txt('4. COMPROMISOS', { bold: true, size: 20 })], { before: 140, after: 60 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: ['ACTIVIDAD / COMPROMISO', 'RESPONSABLE', 'FECHA LÍMITE'].map((h) => new TableCell({
                borders: cellBorders,
                shading: { fill: 'F3F4F6', type: ShadingType.CLEAR },
                children: [p([txt(h, { bold: true, size: 18 })], { align: AlignmentType.CENTER })]
              }))
            }),
            new TableRow({
              children: ['{#compromisos}{actividad}', '{responsable}', '{fecha}{/compromisos}'].map((t) => new TableCell({
                borders: cellBorders,
                children: [p([txt(t, { size: 18 })])]
              }))
            })
          ]
        }),
        p([txt('PRÓXIMA REUNIÓN: ', { bold: true }), txt('{proxima_reunion}')], { before: 140, after: 200 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  borders: cellBorders,
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  children: [
                    p([txt('RESPONSABLE DE LA REUNIÓN', { bold: true, size: 18 })], { after: 240 }),
                    p([txt('{responsable_nombre}', { bold: true, size: 18 })], { after: 20 }),
                    p([txt('{responsable_cargo}', { size: 18 })])
                  ]
                }),
                new TableCell({
                  borders: cellBorders,
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  children: [
                    p([txt('ELABORÓ / REVISÓ', { bold: true, size: 18 })], { after: 240 }),
                    p([txt('{elaboro_nombre}', { bold: true, size: 18 })], { after: 20 }),
                    p([txt('{elaboro_cargo}', { size: 18 })])
                  ]
                })
              ]
            })
          ]
        })
      ]
    }]
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(templatesDir, 'F-CIG-03_Acta.docx'), buf);
}

// 3. Circular_Institucional.docx
async function generateCircular() {
  const doc = new Document({
    sections: [{
      properties: {
        page: { margin: { top: 1100, bottom: 1100, left: 1100, right: 1100 } }
      },
      headers: { default: buildMembreteHeader() },
      footers: { default: buildFooter() },
      children: [
        p([txt('CIRCULAR No. {circular_no}', { bold: true, size: 24 })], { align: AlignmentType.CENTER, before: 120, after: 180 }),
        p([txt('PARA: ', { bold: true }), txt('{para}')], { after: 80 }),
        p([txt('DE: ', { bold: true }), txt('{de}')], { after: 80 }),
        p([txt('ASUNTO: ', { bold: true }), txt('{asunto}')], { after: 180 }),
        p([txt('{introduccion}')], { align: AlignmentType.JUSTIFIED, after: 160 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: ['FECHA', 'HORA', 'ACTIVIDAD', 'DESCRIPCIÓN'].map((h) => new TableCell({
                borders: cellBorders,
                shading: { fill: '065F46', type: ShadingType.CLEAR },
                children: [p([txt(h, { bold: true, size: 18, color: 'FFFFFF' })], { align: AlignmentType.CENTER })]
              }))
            }),
            new TableRow({
              children: ['{#cronograma}{fecha}', '{hora}', '{actividad}', '{descripcion}{/cronograma}'].map((t) => new TableCell({
                borders: cellBorders,
                children: [p([txt(t, { size: 18 })])]
              }))
            })
          ]
        }),
        p([txt('{cierre}')], { align: AlignmentType.JUSTIFIED, before: 180, after: 120 }),
        p([txt('Cordialmente,')], { after: 280 }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  borders: { top: BorderStyle.NONE, bottom: BorderStyle.NONE, left: BorderStyle.NONE, right: BorderStyle.NONE },
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  children: [
                    p([txt('{secretario_nombre}', { bold: true, size: 19 })], { after: 20 }),
                    p([txt('{secretario_cargo}', { size: 18 })])
                  ]
                }),
                new TableCell({
                  borders: { top: BorderStyle.NONE, bottom: BorderStyle.NONE, left: BorderStyle.NONE, right: BorderStyle.NONE },
                  width: { size: 50, type: WidthType.PERCENTAGE },
                  children: [
                    p([txt('{directora_nombre}', { bold: true, size: 19 })], { after: 20 }),
                    p([txt('{directora_cargo}', { size: 18 })])
                  ]
                })
              ]
            })
          ]
        }),
        p([txt('Proyectó / Elaboró: {proyecto}', { size: 16, color: '4B5563' })], { before: 240, after: 20 }),
        p([txt('Revisó: {reviso}', { size: 16, color: '4B5563' })], { after: 0 })
      ]
    }]
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(templatesDir, 'Circular_Institucional.docx'), buf);
}

(async () => {
  await generateAsistencia();
  await generateActa();
  await generateCircular();
  console.log('Plantillas creadas correctamente en server/templates:');
  console.log(fs.readdirSync(templatesDir).filter((f) => f.endsWith('.docx')));
})();