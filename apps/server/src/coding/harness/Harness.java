// Test harness for coding rounds in Java (033 research R5).
//
// Compiled with the person's Solution.java and the generated Call.java inside the run's container.
// Reads {"fn", "tests"} from stdin and calls the method once per test through Call.call(). Each
// result is one line on stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it.
// Java has no JSON in its standard library, so a small reader and writer are here. The container
// is the isolation boundary (docs/decisions.md D-523, D-525). ListNode and TreeNode (034) are
// classes here; Json.as builds them from arrays and Json.write writes them back as arrays.
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.lang.reflect.Array;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}

final class NodeLimit extends RuntimeException {
    NodeLimit(String message) { super(message); }
}

final class Nodes {
    static final int MAX = 100000;

    static ListNode list(List<?> values) {
        ListNode head = null;
        for (int i = values.size() - 1; i >= 0; i--) head = new ListNode(((Number) values.get(i)).intValue(), head);
        return head;
    }

    /** A tree from its level order, with null for a missing child. */
    static TreeNode tree(List<?> values) {
        if (values.isEmpty()) return null;
        TreeNode root = new TreeNode(((Number) values.get(0)).intValue());
        List<TreeNode> queue = new ArrayList<>(List.of(root));
        int i = 1;
        for (int q = 0; q < queue.size() && i < values.size(); q++) {
            TreeNode node = queue.get(q);
            if (i < values.size() && values.get(i) != null) { node.left = new TreeNode(((Number) values.get(i)).intValue()); queue.add(node.left); }
            i++;
            if (i < values.size() && values.get(i) != null) { node.right = new TreeNode(((Number) values.get(i)).intValue()); queue.add(node.right); }
            i++;
        }
        return root;
    }

    static List<Object> values(ListNode head) {
        List<Object> out = new ArrayList<>();
        for (ListNode n = head; n != null; n = n.next) {
            if (out.size() >= MAX) throw new NodeLimit("The returned list has a cycle or more than " + MAX + " nodes.");
            out.add(n.val);
        }
        return out;
    }

    static List<Object> values(TreeNode root) {
        List<Object> out = new ArrayList<>();
        List<TreeNode> queue = new ArrayList<>();
        queue.add(root);
        for (int q = 0; q < queue.size(); q++) {
            if (queue.size() > 2 * MAX + 1) throw new NodeLimit("The returned tree has a cycle or more than " + MAX + " nodes.");
            TreeNode node = queue.get(q);
            if (node == null) { out.add(null); continue; }
            out.add(node.val);
            queue.add(node.left);
            queue.add(node.right);
        }
        while (!out.isEmpty() && out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out;
    }
}

final class Json {
    private final String text;
    private int at;

    private Json(String text) {
        this.text = text;
    }

    static Object parse(String text) {
        Json reader = new Json(text);
        reader.space();
        return reader.value();
    }

    private void space() {
        while (at < text.length() && Character.isWhitespace(text.charAt(at))) at++;
    }

    private Object value() {
        char c = text.charAt(at);
        if (c == '{') return object();
        if (c == '[') return array();
        if (c == '"') return string();
        if (text.startsWith("true", at)) { at += 4; return Boolean.TRUE; }
        if (text.startsWith("false", at)) { at += 5; return Boolean.FALSE; }
        if (text.startsWith("null", at)) { at += 4; return null; }
        return number();
    }

    private Map<String, Object> object() {
        Map<String, Object> out = new LinkedHashMap<>();
        at++;
        space();
        if (text.charAt(at) == '}') { at++; return out; }
        while (true) {
            space();
            String key = string();
            space();
            at++; // :
            space();
            out.put(key, value());
            space();
            if (text.charAt(at++) == '}') return out;
        }
    }

    private List<Object> array() {
        List<Object> out = new ArrayList<>();
        at++;
        space();
        if (text.charAt(at) == ']') { at++; return out; }
        while (true) {
            space();
            out.add(value());
            space();
            if (text.charAt(at++) == ']') return out;
        }
    }

    private String string() {
        StringBuilder out = new StringBuilder();
        at++;
        while (true) {
            char c = text.charAt(at++);
            if (c == '"') return out.toString();
            if (c != '\\') { out.append(c); continue; }
            char e = text.charAt(at++);
            switch (e) {
                case 'n' -> out.append('\n');
                case 't' -> out.append('\t');
                case 'r' -> out.append('\r');
                case 'b' -> out.append('\b');
                case 'f' -> out.append('\f');
                case 'u' -> { out.append((char) Integer.parseInt(text.substring(at, at + 4), 16)); at += 4; }
                default -> out.append(e);
            }
        }
    }

    private Object number() {
        int start = at;
        while (at < text.length() && "+-0123456789.eE".indexOf(text.charAt(at)) >= 0) at++;
        String n = text.substring(start, at);
        return n.contains(".") || n.contains("e") || n.contains("E") ? (Object) Double.parseDouble(n) : (Object) Long.parseLong(n);
    }

    /** The Java class of a neutral type: int[][] is int[][].class, map<string, T> is Map. */
    static Class<?> classOf(String type) {
        if (type.endsWith("[]")) return classOf(type.substring(0, type.length() - 2)).arrayType();
        if (type.startsWith("map<")) return Map.class;
        return switch (type) {
            case "ListNode" -> ListNode.class;
            case "TreeNode" -> TreeNode.class;
            case "int" -> int.class;
            case "long" -> long.class;
            case "double" -> double.class;
            case "bool" -> boolean.class;
            default -> String.class;
        };
    }

    /** A JSON value as the neutral type's Java value (arrays for lists, HashMap for maps). */
    static Object as(Object value, String type) {
        if (value == null) return null;
        if (type.endsWith("[]")) {
            String inner = type.substring(0, type.length() - 2);
            List<?> list = (List<?>) value;
            Object out = Array.newInstance(classOf(inner), list.size());
            for (int i = 0; i < list.size(); i++) Array.set(out, i, as(list.get(i), inner));
            return out;
        }
        if (type.startsWith("map<")) {
            String inner = type.substring(type.indexOf(',') + 1, type.length() - 1).trim();
            Map<String, Object> out = new HashMap<>();
            for (Map.Entry<?, ?> e : ((Map<?, ?>) value).entrySet()) out.put((String) e.getKey(), as(e.getValue(), inner));
            return out;
        }
        return switch (type) {
            case "ListNode" -> Nodes.list((List<?>) value);
            case "TreeNode" -> Nodes.tree((List<?>) value);
            case "int" -> ((Number) value).intValue();
            case "long" -> ((Number) value).longValue();
            case "double" -> ((Number) value).doubleValue();
            default -> value;
        };
    }

    static String write(Object v) {
        StringBuilder out = new StringBuilder();
        write(v, out);
        return out.toString();
    }

    private static void write(Object v, StringBuilder out) {
        if (v == null) out.append("null");
        else if (v instanceof ListNode n) write(Nodes.values(n), out);
        else if (v instanceof TreeNode n) write(Nodes.values(n), out);
        else if (v instanceof Boolean || v instanceof Integer || v instanceof Long || v instanceof Short || v instanceof Byte) out.append(v);
        else if (v instanceof Double || v instanceof Float) {
            double d = ((Number) v).doubleValue();
            if (Double.isFinite(d)) out.append(d); else quote(String.valueOf(d), out);
        } else if (v instanceof String || v instanceof Character) quote(v.toString(), out);
        else if (v.getClass().isArray()) {
            out.append('[');
            for (int i = 0; i < Array.getLength(v); i++) { if (i > 0) out.append(','); write(Array.get(v, i), out); }
            out.append(']');
        } else if (v instanceof Collection<?> c) {
            out.append('[');
            boolean first = true;
            for (Object x : c) { if (!first) out.append(','); first = false; write(x, out); }
            out.append(']');
        } else if (v instanceof Map<?, ?> m) {
            out.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> e : m.entrySet()) { if (!first) out.append(','); first = false; quote(String.valueOf(e.getKey()), out); out.append(':'); write(e.getValue(), out); }
            out.append('}');
        } else quote(v.toString(), out);
    }

    static void quote(String s, StringBuilder out) {
        out.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> { if (c < 0x20) out.append(String.format("\\u%04x", (int) c)); else out.append(c); }
            }
        }
        out.append('"');
    }
}

public final class Harness {
    private static final int STDOUT_MAX = 4096;

    private static String describe(Throwable error) {
        if (error instanceof NodeLimit) return error.getMessage();
        String message = error.getClass().getSimpleName() + (error.getMessage() == null ? "" : ": " + error.getMessage());
        if (message.length() > 1000) message = message.substring(0, 999) + "…";
        for (StackTraceElement frame : error.getStackTrace()) {
            if ("Solution.java".equals(frame.getFileName())) return message + " (line " + frame.getLineNumber() + ")";
        }
        return message;
    }

    private static String captured(ByteArrayOutputStream buffer) {
        String text = buffer.toString(StandardCharsets.UTF_8);
        return text.length() > STDOUT_MAX ? text.substring(0, STDOUT_MAX) + "\n… (output cut)" : text;
    }

    public static void main(String[] argv) throws Exception {
        String nonce = System.getenv("NONCE");
        PrintStream out = new PrintStream(new java.io.FileOutputStream(java.io.FileDescriptor.out), true, StandardCharsets.UTF_8);
        PrintStream realErr = System.err;
        Map<?, ?> config = (Map<?, ?>) Json.parse(new String(System.in.readAllBytes(), StandardCharsets.UTF_8));
        List<?> tests = (List<?>) config.get("tests");
        for (int i = 0; i < tests.size(); i++) {
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            PrintStream capture = new PrintStream(buffer, true, StandardCharsets.UTF_8);
            System.setOut(capture);
            System.setErr(capture);
            String value = null;
            Throwable error = null;
            long start = System.nanoTime();
            try {
                value = Json.write(Call.call((List<?>) tests.get(i)));
            } catch (Throwable e) {
                error = e;
            }
            double ms = (System.nanoTime() - start) / 1e6;
            System.setOut(out);
            System.setErr(realErr);
            StringBuilder line = new StringBuilder("{\"i\":").append(i).append(",\"stdout\":");
            Json.quote(captured(buffer), line);
            line.append(",\"error\":");
            if (error == null) line.append("null,\"value\":").append(value);
            else Json.quote(describe(error), line);
            line.append(",\"ms\":").append(Math.round(ms * 1000) / 1000.0).append('}');
            out.println("@@" + nonce + " " + line);
        }
    }
}
