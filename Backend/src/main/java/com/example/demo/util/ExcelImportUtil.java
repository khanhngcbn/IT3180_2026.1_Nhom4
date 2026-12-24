package com.example.demo.util;

import org.apache.poi.ss.usermodel.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.*;

/** Đọc file Excel nhập liệu: tìm dòng tiêu đề theo tên cột rồi trả về từng dòng dữ liệu. */
public final class ExcelImportUtil {

    public static final int MAX_ROWS = 300;
    private static final int HEADER_SEARCH_ROWS = 10;
    private static final DateTimeFormatter VN_DATE =
            DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT);

    private ExcelImportUtil() {
    }

    /** Một cột cần đọc: các tên tiêu đề được chấp nhận (tên đầu tiên dùng để báo lỗi). */
    public record Column(String key, boolean required, String... titles) {
    }

    /** Một dòng dữ liệu; number là số dòng hiển thị trong Excel. */
    public record Row(int number, Map<String, String> values) {
        public String get(String key) {
            return values.getOrDefault(key, "");
        }
    }

    public record RowError(int row, String message) {
    }

    /** Lỗi của cả file (sai định dạng, thiếu cột, không có dữ liệu). */
    public static class InvalidFileException extends Exception {
        public InvalidFileException(String message) {
            super(message);
        }
    }

    public static List<Row> read(MultipartFile file, List<Column> columns) throws InvalidFileException {
        if (file == null || file.isEmpty()) throw new InvalidFileException("Vui lòng chọn file Excel có dữ liệu");
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!name.endsWith(".xlsx")) throw new InvalidFileException("Chỉ nhận file Excel đuôi .xlsx");

        try (InputStream in = file.getInputStream(); Workbook workbook = WorkbookFactory.create(in)) {
            return readSheet(workbook.getSheetAt(0), columns);
        } catch (InvalidFileException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidFileException("Không đọc được file, hãy kiểm tra lại file Excel");
        }
    }

    private static List<Row> readSheet(Sheet sheet, List<Column> columns) throws InvalidFileException {
        Map<String, Integer> positions = new HashMap<>();
        int headerRow = -1;
        for (int i = 0; i <= Math.min(sheet.getLastRowNum(), HEADER_SEARCH_ROWS - 1); i++) {
            Map<String, Integer> found = matchHeader(sheet.getRow(i), columns);
            if (found.size() > positions.size()) {
                positions = found;
                headerRow = i;
            }
        }
        List<String> missing = new ArrayList<>();
        for (Column c : columns) {
            if (c.required() && !positions.containsKey(c.key())) missing.add(c.titles()[0]);
        }
        if (!missing.isEmpty()) throw new InvalidFileException("File thiếu cột: " + String.join(", ", missing));

        List<Row> rows = new ArrayList<>();
        for (int i = headerRow + 1; i <= sheet.getLastRowNum(); i++) {
            org.apache.poi.ss.usermodel.Row source = sheet.getRow(i);
            if (source == null) continue;
            Map<String, String> values = new HashMap<>();
            positions.forEach((key, index) -> values.put(key, text(source.getCell(index))));
            if (values.values().stream().allMatch(String::isEmpty)) continue; // dòng trống
            rows.add(new Row(i + 1, values));
            if (rows.size() > MAX_ROWS) {
                throw new InvalidFileException("Mỗi lần chỉ nhập tối đa " + MAX_ROWS + " dòng, hãy tách nhỏ file");
            }
        }
        if (rows.isEmpty()) throw new InvalidFileException("File chưa có dòng dữ liệu nào");
        return rows;
    }

    private static Map<String, Integer> matchHeader(org.apache.poi.ss.usermodel.Row row, List<Column> columns) {
        Map<String, Integer> found = new HashMap<>();
        if (row == null) return found;
        for (Cell cell : row) {
            String title = normalize(text(cell));
            if (title.isEmpty()) continue;
            for (Column c : columns) {
                if (Arrays.stream(c.titles()).anyMatch(t -> normalize(t).equals(title))) {
                    found.putIfAbsent(c.key(), cell.getColumnIndex());
                }
            }
        }
        return found;
    }

    private static String text(Cell cell) {
        if (cell == null) return "";
        CellType type = cell.getCellType() == CellType.FORMULA ? cell.getCachedFormulaResultType() : cell.getCellType();
        return switch (type) {
            case STRING -> cell.getStringCellValue().strip();
            case NUMERIC -> DateUtil.isCellDateFormatted(cell)
                    ? cell.getLocalDateTimeCellValue().toLocalDate().toString()
                    : new BigDecimal(Double.toString(cell.getNumericCellValue())).stripTrailingZeros().toPlainString();
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> "";
        };
    }

    /** Bỏ dấu, chữ hoa, ký hiệu và phần trong ngoặc: "Diện tích (m²)" và "dien tich" coi như nhau. */
    public static String normalize(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value.replaceAll("\\(.*?\\)", ""), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace('đ', 'd').replace('Đ', 'D')
                .toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim();
    }

    /** Ngày dạng 20/05/1990 hoặc ô định dạng ngày của Excel; sai thì trả null. */
    public static LocalDate parseDate(String value) {
        try {
            return value.contains("/") ? LocalDate.parse(value, VN_DATE) : LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    /** Số dạng 65.5 hoặc 65,5; sai thì trả null. */
    public static BigDecimal parseNumber(String value) {
        try {
            return new BigDecimal(value.replace(',', '.'));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static ResponseEntity<?> fileError(String message) {
        return ResponseEntity.badRequest().body(Map.of("message", message, "errors", List.of()));
    }

    public static ResponseEntity<?> rowErrors(List<RowError> errors) {
        return ResponseEntity.badRequest().body(Map.of(
                "message", "File có " + errors.size() + " dòng chưa đúng nên chưa nhập dòng nào. Hãy sửa rồi chọn lại file.",
                "errors", errors));
    }
}
