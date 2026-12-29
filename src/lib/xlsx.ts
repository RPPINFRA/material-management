import { strToU8, zipSync, type Zippable } from 'fflate';

export interface Style {
  bold?: boolean;
  size?: number;
  color?: string;
  fill?: string;
  format?: string;
  align?: 'left' | 'center' | 'right';
  indent?: number;
  wrap?: boolean;
  line?: string;
}

export interface Cell {
  value?: string | number | null | undefined;
  formula?: string;
  style?: Style | undefined;
}

export interface Row {
  height?: number;
  cells: Cell[];
}

interface Range<T> {
  at: string;
  values: T[];
}

export interface Chart {
  title: string;
  from: [column: number, row: number];
  to: [column: number, row: number];
  labels: Range<string>;
  series: { name: Range<string>; values: Range<number>; color: string }[];
  format: string;
}

export interface Sheet {
  name: string;
  color: string;
  widths: number[];
  rows: Row[];
  merges?: string[];
  freeze?: string;
  filter?: string;
  dataBar?: { range: string; color: string };
  repeatRow?: number;
  isPortrait?: boolean;
  logo?: Uint8Array;
  chart?: Chart;
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const DOC = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const DRAW = 'http://schemas.openxmlformats.org/drawingml/2006';
const TYPE = 'application/vnd.openxmlformats-officedocument';
const FONT = 'Calibri';

const escape = (text: string) =>
  text
    .toWellFormed()
    .replace(/(?![\t\n\r])\p{Cc}|[\uFFFE\uFFFF]/gu, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export function columnName(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26 ? letter : columnName(Math.floor(index / 26) - 1) + letter;
}

const quoted = (name: string) => `'${name.replaceAll("'", "''")}'`;
const absolute = (range: string) => range.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2');

function createStyles() {
  const fonts: string[] = [];
  const fills = [
    '<fill><patternFill/></fill>',
    '<fill><patternFill patternType="gray125"/></fill>',
  ];
  const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
  const formats: string[] = [];
  const cells: string[] = [];
  const indexIn = (list: string[], xml: string) => {
    if (!list.includes(xml)) list.push(xml);
    return list.indexOf(xml);
  };
  const add = (style: Style = {}) => {
    const { bold, size = 11, color = '1E293B', fill, format, indent, wrap, line } = style;
    const align = style.align ?? (indent ? 'left' : undefined);
    const font = indexIn(
      fonts,
      `<font>${bold ? '<b/>' : ''}<sz val="${size}"/><color rgb="FF${color}"/><name val="${FONT}"/><family val="2"/></font>`,
    );
    const fillId = fill
      ? indexIn(
          fills,
          `<fill><patternFill patternType="solid"><fgColor rgb="FF${fill}"/><bgColor indexed="64"/></patternFill></fill>`,
        )
      : 0;
    const border = line
      ? indexIn(
          borders,
          `<border><left/><right/><top/><bottom style="thin"><color rgb="FF${line}"/></bottom><diagonal/></border>`,
        )
      : 0;
    const numFmt = format ? 164 + indexIn(formats, format) : 0;
    const alignment = `<alignment vertical="center"${align ? ` horizontal="${align}"` : ''}${indent ? ` indent="${indent}"` : ''}${wrap ? ' wrapText="1"' : ''}/>`;
    return indexIn(
      cells,
      `<xf numFmtId="${numFmt}" fontId="${font}" fillId="${fillId}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${alignment}</xf>`,
    );
  };
  add();
  const list = (tag: string, items: string[]) =>
    `<${tag} count="${items.length}">${items.join('')}</${tag}>`;
  const toXml = () =>
    `${HEAD}<styleSheet xmlns="${MAIN}">${
      formats.length > 0
        ? list(
            'numFmts',
            formats.map(
              (format, index) =>
                `<numFmt numFmtId="${164 + index}" formatCode="${escape(format)}"/>`,
            ),
          )
        : ''
    }${list('fonts', fonts)}${list('fills', fills)}${list('borders', borders)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${list('cellXfs', cells)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return { add, toXml };
}

function cellXml(cell: Cell, ref: string, style: number): string {
  const { value, formula } = cell;
  const start = `<c r="${ref}" s="${style}"`;
  if (formula !== undefined) {
    return `${start}><f>${escape(formula)}</f><v>${Number(value ?? 0)}</v></c>`;
  }
  if (typeof value === 'number') return `${start}><v>${value}</v></c>`;
  if (!value) return `${start}/>`;
  return `${start} t="inlineStr"><is><t xml:space="preserve">${escape(value)}</t></is></c>`;
}

function sheetXml(sheet: Sheet, isFirst: boolean, addStyle: (style?: Style) => number): string {
  const rows = sheet.rows.map((row, y) => {
    const cells = row.cells.map((cell, x) =>
      cellXml(cell, `${columnName(x)}${y + 1}`, addStyle(cell.style)),
    );
    const height = row.height ? ` ht="${row.height}" customHeight="1"` : '';
    return `<row r="${y + 1}"${height}>${cells.join('')}</row>`;
  });
  const split = /^([A-Z]+)(\d+)$/.exec(sheet.freeze ?? '');
  const across = split ? split[1]!.charCodeAt(0) - 65 : 0;
  const down = split ? Number(split[2]) - 1 : 0;
  const corner = across > 0 ? 'bottomRight' : 'bottomLeft';
  const pane = split
    ? `<pane${across > 0 ? ` xSplit="${across}"` : ''} ySplit="${down}" topLeftCell="${sheet.freeze}" activePane="${corner}" state="frozen"/><selection pane="${corner}" activeCell="${sheet.freeze}" sqref="${sheet.freeze}"/>`
    : '';
  const merges = sheet.merges ?? [];
  const bar = sheet.dataBar;
  return [
    `${HEAD}<worksheet xmlns="${MAIN}" xmlns:r="${DOC}">`,
    `<sheetPr><tabColor rgb="FF${sheet.color}"/><pageSetUpPr fitToPage="1"/></sheetPr>`,
    `<sheetViews><sheetView showGridLines="0"${isFirst ? ' tabSelected="1"' : ''} workbookViewId="0">${pane}</sheetView></sheetViews>`,
    '<sheetFormatPr defaultRowHeight="20" customHeight="1"/>',
    `<cols>${sheet.widths.map((width, x) => `<col min="${x + 1}" max="${x + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>`,
    `<sheetData>${rows.join('')}</sheetData>`,
    sheet.filter ? `<autoFilter ref="${sheet.filter}"/>` : '',
    merges.length > 0
      ? `<mergeCells count="${merges.length}">${merges.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>`
      : '',
    bar
      ? `<conditionalFormatting sqref="${bar.range}"><cfRule type="dataBar" priority="1"><dataBar><cfvo type="num" val="0"/><cfvo type="num" val="1"/><color rgb="FF${bar.color}"/></dataBar></cfRule></conditionalFormatting>`
      : '',
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>',
    `<pageSetup paperSize="9" orientation="${sheet.isPortrait ? 'portrait' : 'landscape'}" fitToWidth="1" fitToHeight="${sheet.isPortrait ? 1 : 0}"/>`,
    '<headerFooter><oddFooter>&amp;L&amp;A&amp;RPage &amp;P of &amp;N</oddFooter></headerFooter>',
    sheet.logo || sheet.chart ? '<drawing r:id="rId1"/>' : '',
    '</worksheet>',
  ].join('');
}

function drawingXml({ logo, chart }: Sheet): string {
  const picture = logo
    ? `<xdr:oneCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:colOff>76200</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>114300</xdr:rowOff></xdr:from><xdr:ext cx="533400" cy="533400"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo" descr="Logo"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="533400" cy="533400"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`
    : '';
  const corner = (tag: string, [column, row]: [number, number]) =>
    `<xdr:${tag}><xdr:col>${column}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
  const graph = chart
    ? `<xdr:twoCellAnchor>${corner('from', chart.from)}${corner('to', chart.to)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="3" name="${escape(chart.title)}" descr="${escape(chart.title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${DRAW}/chart"><c:chart xmlns:c="${DRAW}/chart" r:id="rId2"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`
    : '';
  return `${HEAD}<xdr:wsDr xmlns:xdr="${DRAW}/spreadsheetDrawing" xmlns:a="${DRAW}/main" xmlns:r="${DOC}">${picture}${graph}</xdr:wsDr>`;
}

function chartXml(chart: Chart, sheetName: string): string {
  const at = (range: string) => escape(`${quoted(sheetName)}!${absolute(range)}`);
  const stored = (kind: 'str' | 'num', { at: range, values }: Range<string | number>) =>
    `<c:${kind}Ref><c:f>${at(range)}</c:f><c:${kind}Cache>${kind === 'num' ? '<c:formatCode>General</c:formatCode>' : ''}<c:ptCount val="${values.length}"/>${values
      .map((value, index) => `<c:pt idx="${index}"><c:v>${escape(String(value))}</c:v></c:pt>`)
      .join('')}</c:${kind}Cache></c:${kind}Ref>`;
  const text = (size: number, isBold = false) =>
    `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}" b="${isBold ? 1 : 0}"><a:solidFill><a:srgbClr val="556274"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-IN"/></a:p></c:txPr>`;
  const series = chart.series.map(
    ({ name, values, color }, index) =>
      `<c:ser><c:idx val="${index}"/><c:order val="${index}"/><c:tx>${stored('str', name)}</c:tx><c:spPr><a:solidFill><a:srgbClr val="${color}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/><c:cat>${stored('str', chart.labels)}</c:cat><c:val>${stored('num', values)}</c:val></c:ser>`,
  );
  return [
    `${HEAD}<c:chartSpace xmlns:c="${DRAW}/chart" xmlns:a="${DRAW}/main" xmlns:r="${DOC}"><c:roundedCorners val="0"/><c:chart>`,
    `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-IN" sz="1200" b="1"><a:solidFill><a:srgbClr val="1E293B"/></a:solidFill></a:rPr><a:t>${escape(chart.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`,
    '<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>',
    ...series,
    '<c:gapWidth val="70"/><c:overlap val="-6"/><c:axId val="101"/><c:axId val="102"/></c:barChart>',
    `<c:catAx><c:axId val="101"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr><a:ln><a:solidFill><a:srgbClr val="DFE6EF"/></a:solidFill></a:ln></c:spPr>${text(900)}<c:crossAx val="102"/></c:catAx>`,
    `<c:valAx><c:axId val="102"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln><a:solidFill><a:srgbClr val="EDF1F7"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="${escape(chart.format)}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${text(900)}<c:crossAx val="101"/></c:valAx>`,
    `</c:plotArea><c:legend><c:legendPos val="t"/><c:overlay val="0"/>${text(900)}</c:legend><c:plotVisOnly val="1"/></c:chart>`,
    '<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="DFE6EF"/></a:solidFill></a:ln></c:spPr></c:chartSpace>',
  ].join('');
}

const relationships = (items: [type: string, target: string][]) =>
  `${HEAD}<Relationships xmlns="${RELS}">${items
    .map(
      ([type, target], index) =>
        `<Relationship Id="rId${index + 1}" Type="${type}" Target="${target}"/>`,
    )
    .join('')}</Relationships>`;

export function toXlsx(
  sheets: Sheet[],
  title: string,
  madeAt = new Date(),
): Uint8Array<ArrayBuffer> {
  const files: Record<string, string | Uint8Array> = {};
  const types: string[] = [];
  const styles = createStyles();
  const part = (path: string, type: string, content: string) => {
    files[path] = content;
    types.push(`<Override PartName="/${path}" ContentType="${type}+xml"/>`);
  };

  sheets.forEach((sheet, index) => {
    const number = index + 1;
    part(
      `xl/worksheets/sheet${number}.xml`,
      `${TYPE}.spreadsheetml.worksheet`,
      sheetXml(sheet, index === 0, styles.add),
    );
    if (!sheet.logo && !sheet.chart) return;
    files[`xl/worksheets/_rels/sheet${number}.xml.rels`] = relationships([
      [`${DOC}/drawing`, `../drawings/drawing${number}.xml`],
    ]);
    part(`xl/drawings/drawing${number}.xml`, `${TYPE}.drawing`, drawingXml(sheet));
    files[`xl/drawings/_rels/drawing${number}.xml.rels`] = relationships([
      [`${DOC}/image`, '../media/logo.png'],
      ...(sheet.chart
        ? [[`${DOC}/chart`, `../charts/chart${number}.xml`] as [string, string]]
        : []),
    ]);
    if (sheet.logo) files['xl/media/logo.png'] = sheet.logo;
    if (sheet.chart) {
      part(
        `xl/charts/chart${number}.xml`,
        `${TYPE}.drawingml.chart`,
        chartXml(sheet.chart, sheet.name),
      );
    }
  });

  const names = sheets.flatMap((sheet, index) => [
    ...(sheet.filter
      ? [
          `<definedName name="_xlnm._FilterDatabase" localSheetId="${index}" hidden="1">${escape(quoted(sheet.name))}!${absolute(sheet.filter)}</definedName>`,
        ]
      : []),
    ...(sheet.repeatRow
      ? [
          `<definedName name="_xlnm.Print_Titles" localSheetId="${index}">${escape(quoted(sheet.name))}!$${sheet.repeatRow}:$${sheet.repeatRow}</definedName>`,
        ]
      : []),
  ]);
  part(
    'xl/workbook.xml',
    `${TYPE}.spreadsheetml.sheet.main`,
    `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${DOC}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets
      .map(
        ({ name }, index) =>
          `<sheet name="${escape(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
      )
      .join(
        '',
      )}</sheets>${names.length > 0 ? `<definedNames>${names.join('')}</definedNames>` : ''}</workbook>`,
  );
  part('xl/styles.xml', `${TYPE}.spreadsheetml.styles`, styles.toXml());
  files['xl/_rels/workbook.xml.rels'] = relationships([
    ...sheets.map((_, index): [string, string] => [
      `${DOC}/worksheet`,
      `worksheets/sheet${index + 1}.xml`,
    ]),
    [`${DOC}/styles`, 'styles.xml'],
  ]);
  part(
    'docProps/core.xml',
    'application/vnd.openxmlformats-package.core-properties',
    `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${escape(title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${madeAt.toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`,
  );
  files['_rels/.rels'] = relationships([
    [`${DOC}/officeDocument`, 'xl/workbook.xml'],
    [
      'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
      'docProps/core.xml',
    ],
  ]);
  const contentTypes = `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${types.join('')}</Types>`;

  const zip: Zippable = { '[Content_Types].xml': strToU8(contentTypes) };
  for (const [path, content] of Object.entries(files)) {
    zip[path] = typeof content === 'string' ? strToU8(content) : content;
  }
  return zipSync(zip);
}
