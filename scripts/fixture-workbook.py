"""Generate or verify the synthetic workbook using only Python's standard library."""
import argparse
import io
import json
import zipfile
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree as ET
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1] / 'packages/fixtures/data/v1'
OUT = ROOT / 'excel.xlsx'
DATE_1904_OUT = ROOT / 'F04' / 'dates-1904.xlsx'
MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'
NS = {'m': MAIN}
SHEETS = ['F01', 'F02', 'F03', 'F04', 'F05']


def json_file(folder, name):
    return json.loads((ROOT / folder / name).read_text(encoding='utf-8'))


def addr(row, col):
    letters = ''
    col += 1
    while col:
        col, remainder = divmod(col - 1, 26)
        letters = chr(65 + remainder) + letters
    return letters + str(row + 1)


def xml_text(value):
    return escape(value).replace('\r', '&#13;')


def spreadsheet(table, preserve_style, date_system):
    cells_by_row = [[] for _ in range(table['rows'])]
    merges = []
    for cell in table['cells']:
        ref = addr(cell['row'], cell['col'])
        value = cell['value']
        kind = value['kind']
        style = ''
        if preserve_style:
            style = {'A1': ' s="1"', 'B1': ' s="2"'}.get(ref, '')
        if kind == 'date' and value['dateSystem'] == date_system:
            xml = f'<c r="{ref}" s="3"><v>{value["serial"]}</v></c>'
        elif kind in ('text', 'date'):
            raw = value.get('value', value.get('originalText', value.get('iso')))
            xml = f'<c r="{ref}"{style} t="inlineStr"><is><t xml:space="preserve">{xml_text(raw)}</t></is></c>'
        elif kind == 'number':
            xml = f'<c r="{ref}"{style}><v>{value["value"]}</v></c>'
        elif kind == 'boolean':
            xml = f'<c r="{ref}" t="b"><v>{int(value["value"])}</v></c>'
        elif kind == 'error':
            xml = f'<c r="{ref}" t="e"><v>{value["displayText"]}</v></c>'
        else:
            xml = f'<c r="{ref}"/>'
        cells_by_row[cell['row']].append(xml)
        if cell['rowSpan'] > 1 or cell['colSpan'] > 1:
            end = addr(cell['row'] + cell['rowSpan'] - 1, cell['col'] + cell['colSpan'] - 1)
            merges.append(f'<mergeCell ref="{ref}:{end}"/>')
    rows = ''.join(f'<row r="{i+1}"' +
                   (f' ht="{[21,15][i]}" customHeight="1"' if preserve_style else '') +
                   f'>{"".join(cells)}</row>' for i, cells in enumerate(cells_by_row))
    columns = '<cols><col min="1" max="1" width="15.3" customWidth="1"/><col min="2" max="2" width="11.3" customWidth="1"/></cols>' if preserve_style else ''
    merged = f'<mergeCells count="{len(merges)}">{"".join(merges)}</mergeCells>' if merges else ''
    span = f'A1:{addr(table["rows"]-1, table["cols"]-1)}'
    return f'<worksheet xmlns="{MAIN}"><dimension ref="{span}"/>{columns}<sheetData>{rows}</sheetData>{merged}</worksheet>'


def generate(date1904=False):
    names = ['F04'] if date1904 else SHEETS
    date_system = '1904' if date1904 else '1900'
    overrides = [('workbook', 'sheet.main'), ('styles', 'styles')]
    overrides += [(f'worksheets/sheet{i}', 'worksheet') for i in range(1, len(names) + 1)]
    types = ''.join(f'<Override PartName="/xl/{part}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.{kind}+xml"/>' for part, kind in overrides)
    relationships = ''.join(f'<Relationship Id="rId{i}" Type="{REL}worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1, len(names) + 1))
    sheets = ''.join(f'<sheet name="{name}" sheetId="{i}" r:id="rId{i}"/>' for i, name in enumerate(names, 1))
    parts = {
        '[Content_Types].xml': f'<Types xmlns="{CT}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>{types}</Types>',
        '_rels/.rels': f'<Relationships xmlns="{PKG}"><Relationship Id="rId1" Type="{REL}officeDocument" Target="xl/workbook.xml"/></Relationships>',
        'xl/workbook.xml': f'<workbook xmlns="{MAIN}" xmlns:r="{REL[:-1]}"><workbookPr date1904="{int(date1904)}"/><sheets>{sheets}</sheets></workbook>',
        'xl/_rels/workbook.xml.rels': f'<Relationships xmlns="{PKG}">{relationships}<Relationship Id="rId{len(names)+1}" Type="{REL}styles" Target="styles.xml"/></Relationships>',
        'xl/styles.xml': f'''<styleSheet xmlns="{MAIN}">
          <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><i/><u/><sz val="11"/><color rgb="FF172938"/><name val="Arial"/></font></fonts>
          <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDF3F7"/></patternFill></fill></fills>
          <borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="dotted"><color rgb="FF223344"/></left><right style="dashed"><color rgb="FF223344"/></right><top style="thin"><color rgb="FF223344"/></top><bottom style="double"><color rgb="FF223344"/></bottom><diagonal/></border></borders>
          <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
          <cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
          <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>''',
    }
    for i, folder in enumerate(names, 1):
        parts[f'xl/worksheets/sheet{i}.xml'] = spreadsheet(json_file(folder, 'input.json'), folder == 'F03', date_system)
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w') as archive:
        for name in sorted(parts):
            archive.writestr(zipfile.ZipInfo(name, (2000, 1, 1, 0, 0, 0)), parts[name].encode('utf-8'))
    return stream.getvalue()


def check(raw, date1904=False):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        members = archive.infolist()
        if len(members) > 20 or sum(m.file_size for m in members) > 200_000:
            raise ValueError('ZIP limits')
        if len({m.filename for m in members}) != len(members):
            raise ValueError('duplicate ZIP name')
        for m in members:
            name = PurePosixPath(m.filename)
            if name.is_absolute() or '..' in name.parts or '\\' in m.filename or not m.filename.endswith(('.xml', '.rels')):
                raise ValueError('invalid ZIP entry')
        xml = {}
        for member in members:
            data = archive.read(member)
            if b'<!' in data:
                raise ValueError('unexpected XML declaration block')
            xml[member.filename] = ET.fromstring(data)
        for root in [xml['_rels/.rels'], xml['xl/_rels/workbook.xml.rels']]:
            for relation in root:
                target = relation.get('Target', '')
                base = 'xl/' if root is xml['xl/_rels/workbook.xml.rels'] else ''
                assert base + target in xml and relation.get('TargetMode') is None
        names = ['F04'] if date1904 else SHEETS
        assert [sheet.get('name') for sheet in xml['xl/workbook.xml'].findall('m:sheets/m:sheet', NS)] == names
        assert xml['xl/workbook.xml'].find('m:workbookPr', NS).get('date1904') == str(int(date1904))
        def sheet(i):
            return xml[f'xl/worksheets/sheet{i}.xml']
        def cells(i):
            return {cell.attrib['r']: cell for cell in sheet(i).findall('m:sheetData/m:row/m:c', NS)}
        if date1904:
            f4 = cells(1)
            assert f4['B2'].get('s') == '3' and f4['B2'].findtext('m:v', namespaces=NS) == '1'
            assert f4['A2'].findtext('m:is/m:t', namespaces=NS) == '1900-03-01'
            return
        f1 = cells(1)
        expected = json_file('F01', 'expected.json')
        assert len(f1) == expected['positions']
        for y, row in enumerate(expected['values']):
            for x, value in enumerate(row):
                cell = f1[addr(y, x)]
                kind = expected['types'][y].split()[x]
                if kind == 'text':
                    element = cell.find('m:is/m:t', NS)
                    assert cell.get('t') == 'inlineStr' and (element.text or '') == value
                elif kind == 'blank':
                    assert cell.get('t') is None and len(cell) == 0
                elif kind == 'boolean':
                    assert cell.get('t') == 'b' and cell.findtext('m:v', namespaces=NS) == str(int(value))
                else:
                    assert cell.get('t') is None and float(cell.findtext('m:v', namespaces=NS)) == value
        assert [m.get('ref') for m in sheet(2).findall('m:mergeCells/m:mergeCell', NS)] == ['A1:B2', 'C1:E1', 'D3:D5']
        assert len(cells(2)) == 18 and [cells(3)[c].get('s') for c in ['A1','B1']] == ['1','2']
        f4 = cells(4)
        assert f4['A1'].findtext('m:is/m:t', namespaces=NS) == '000123'
        assert f4['B1'].findtext('m:is/m:t', namespaces=NS) == '12345678901234567890'
        assert f4['A2'].findtext('m:v', namespaces=NS) == '61'
        assert f4['C2'].findtext('m:is/m:t', namespaces=NS) == '2/29/1900'
        assert f4['D2'].get('t') == 'e'
        f5 = cells(5)
        assert f5['A2'].findtext('m:is/m:t', namespaces=NS) == 'a\r\nb'
        assert f5['C2'].findtext('m:is/m:t', namespaces=NS) == 'tab\t"quote" &'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    for date1904, path in [(False, OUT), (True, DATE_1904_OUT)]:
        archive = generate(date1904)
        assert archive == generate(date1904)
        check(archive, date1904)
        if args.write:
            path.write_bytes(archive)
        else:
            assert path.read_bytes() == archive, 'XLSX drift'
    print('Synthetic XLSX: 2 deterministic workbooks, 6 sheet/relationship/oracle checks')
