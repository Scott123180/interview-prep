// Test harness for coding rounds in C++ (033 research R5).
//
// Included by the generated main.cpp after <bits/stdc++.h> (precompiled in the image) and before
// the person's solution.cpp. Reads {"fn", "tests"} from stdin and calls the method once per test
// through the generated call. Each result is one line on stdout, "@@<NONCE> <json>" with the value
// as JSON; the server compares it. C++ has no JSON in its standard library, so a small reader and
// writer are here. Printed output is captured per test by pointing fd 1 at a scratch file. The
// container is the isolation boundary (docs/decisions.md D-523, D-525). ListNode and TreeNode
// (034) are defined here, before the person's code; read() builds them from arrays and to_json()
// writes them back as arrays.
#pragma once
#include <fcntl.h>
#include <unistd.h>

struct ListNode {
  int val;
  ListNode* next;
  ListNode(int x = 0, ListNode* next = nullptr) : val(x), next(next) {}
};

struct TreeNode {
  int val;
  TreeNode* left;
  TreeNode* right;
  TreeNode(int x = 0, TreeNode* left = nullptr, TreeNode* right = nullptr) : val(x), left(left), right(right) {}
};

namespace ipharness {

struct Json {
  enum Kind { Null, Bool, Number, String, Array, Object } kind = Null;
  bool boolean = false;
  double number = 0;
  long long integer = 0;
  std::string text;
  std::vector<Json> items;
  std::vector<std::pair<std::string, Json>> fields;
};

struct Reader {
  const std::string& s;
  size_t at = 0;
  void space() { while (at < s.size() && std::isspace(static_cast<unsigned char>(s[at]))) at++; }
  std::string str() {
    std::string out;
    at++;
    while (s[at] != '"') {
      char c = s[at++];
      if (c != '\\') { out += c; continue; }
      char e = s[at++];
      if (e == 'n') out += '\n';
      else if (e == 't') out += '\t';
      else if (e == 'r') out += '\r';
      else if (e == 'b') out += '\b';
      else if (e == 'f') out += '\f';
      else if (e == 'u') { unsigned code = std::stoul(s.substr(at, 4), nullptr, 16); at += 4; utf8(code, out); }
      else out += e;
    }
    at++;
    return out;
  }
  static void utf8(unsigned c, std::string& out) {
    if (c < 0x80) out += static_cast<char>(c);
    else if (c < 0x800) { out += static_cast<char>(0xC0 | (c >> 6)); out += static_cast<char>(0x80 | (c & 0x3F)); }
    else { out += static_cast<char>(0xE0 | (c >> 12)); out += static_cast<char>(0x80 | ((c >> 6) & 0x3F)); out += static_cast<char>(0x80 | (c & 0x3F)); }
  }
  Json value() {
    space();
    Json j;
    char c = s[at];
    if (c == '{') {
      j.kind = Json::Object; at++; space();
      if (s[at] == '}') { at++; return j; }
      while (true) { space(); std::string k = str(); space(); at++; Json v = value(); j.fields.emplace_back(k, v); space(); if (s[at++] == '}') return j; }
    }
    if (c == '[') {
      j.kind = Json::Array; at++; space();
      if (s[at] == ']') { at++; return j; }
      while (true) { j.items.push_back(value()); space(); if (s[at++] == ']') return j; }
    }
    if (c == '"') { j.kind = Json::String; j.text = str(); return j; }
    if (s.compare(at, 4, "true") == 0) { at += 4; j.kind = Json::Bool; j.boolean = true; return j; }
    if (s.compare(at, 5, "false") == 0) { at += 5; j.kind = Json::Bool; return j; }
    if (s.compare(at, 4, "null") == 0) { at += 4; return j; }
    size_t start = at;
    while (at < s.size() && std::strchr("+-0123456789.eE", s[at])) at++;
    std::string n = s.substr(start, at - start);
    j.kind = Json::Number; j.number = std::stod(n); j.integer = std::llround(j.number);
    if (n.find_first_of(".eE") == std::string::npos) j.integer = std::stoll(n);
    return j;
  }
};

inline const Json* field(const Json& j, const std::string& key) {
  for (const auto& [k, v] : j.fields) if (k == key) return &v;
  return nullptr;
}

// The container overloads, declared first so lists of maps and maps of maps find each other.
template <class T> void read(const Json& j, std::vector<T>& v);
template <class T> void read(const Json& j, std::unordered_map<std::string, T>& v);
template <class T> std::string to_json(const std::vector<T>& v);
template <class T> std::string to_json(const std::unordered_map<std::string, T>& m);
template <class T> std::string to_json(const std::map<std::string, T>& m);

struct NodeLimit : std::runtime_error {
  using std::runtime_error::runtime_error;
};
constexpr size_t NODE_MAX = 100000;
inline void read(const Json& j, ListNode*& v);
inline void read(const Json& j, TreeNode*& v);
inline std::string to_json(ListNode* v);
inline std::string to_json(TreeNode* v);

// Reading arguments into the signature's C++ types.
inline void read(const Json& j, int& v) { v = static_cast<int>(j.integer); }
inline void read(const Json& j, long& v) { v = static_cast<long>(j.integer); }
inline void read(const Json& j, long long& v) { v = j.integer; }
inline void read(const Json& j, double& v) { v = j.number; }
inline void read(const Json& j, bool& v) { v = j.boolean; }
inline void read(const Json& j, std::string& v) { v = j.text; }
template <class T> void read(const Json& j, std::vector<T>& v) {
  v.clear();
  for (const auto& item : j.items) { T x{}; read(item, x); v.push_back(std::move(x)); }
}
template <class T> void read(const Json& j, std::unordered_map<std::string, T>& v) {
  for (const auto& [k, item] : j.fields) { T x{}; read(item, x); v.emplace(k, std::move(x)); }
}
inline void read(const Json& j, ListNode*& v) {
  v = nullptr;
  for (size_t i = j.items.size(); i-- > 0;) v = new ListNode(static_cast<int>(j.items[i].integer), v);
}
/** A tree from its level order, with null for a missing child. */
inline void read(const Json& j, TreeNode*& v) {
  v = nullptr;
  const auto& values = j.items;
  if (values.empty()) return;
  v = new TreeNode(static_cast<int>(values[0].integer));
  std::vector<TreeNode*> queue{v};
  size_t i = 1;
  for (size_t q = 0; q < queue.size() && i < values.size(); q++) {
    for (TreeNode** side : {&queue[q]->left, &queue[q]->right}) {
      if (i < values.size() && values[i].kind != Json::Null) queue.push_back(*side = new TreeNode(static_cast<int>(values[i].integer)));
      i++;
    }
  }
}
template <class T> T from_json(const Json& j) { T v{}; read(j, v); return v; }

// Writing results as JSON.
inline std::string quote(const std::string& s) {
  std::string out = "\"";
  for (unsigned char c : s) {
    if (c == '"') out += "\\\"";
    else if (c == '\\') out += "\\\\";
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else if (c == '\t') out += "\\t";
    else if (c < 0x20) { char buf[8]; std::snprintf(buf, sizeof buf, "\\u%04x", c); out += buf; }
    else out += static_cast<char>(c);
  }
  return out + "\"";
}
inline std::string to_json(bool v) { return v ? "true" : "false"; }
inline std::string to_json(int v) { return std::to_string(v); }
inline std::string to_json(long v) { return std::to_string(v); }
inline std::string to_json(long long v) { return std::to_string(v); }
inline std::string to_json(unsigned v) { return std::to_string(v); }
inline std::string to_json(unsigned long v) { return std::to_string(v); }
inline std::string to_json(unsigned long long v) { return std::to_string(v); }
inline std::string to_json(double v) {
  if (!std::isfinite(v)) return quote(std::to_string(v));
  char buf[32];
  std::snprintf(buf, sizeof buf, "%.17g", v);
  return buf;
}
inline std::string to_json(const std::string& v) { return quote(v); }
inline std::string to_json(const char* v) { return quote(v); }
inline std::string to_json(ListNode* v) {
  std::string out = "[";
  for (size_t n = 0; v; v = v->next, n++) {
    if (n >= NODE_MAX) throw NodeLimit("The returned list has a cycle or more than 100000 nodes.");
    out += (n ? "," : "") + std::to_string(v->val);
  }
  return out + "]";
}
inline std::string to_json(TreeNode* root) {
  std::vector<TreeNode*> queue{root};
  std::vector<std::string> values;
  for (size_t q = 0; q < queue.size(); q++) {
    if (queue.size() > 2 * NODE_MAX + 1) throw NodeLimit("The returned tree has a cycle or more than 100000 nodes.");
    TreeNode* node = queue[q];
    if (!node) { values.push_back("null"); continue; }
    values.push_back(std::to_string(node->val));
    queue.push_back(node->left);
    queue.push_back(node->right);
  }
  while (!values.empty() && values.back() == "null") values.pop_back();
  std::string out = "[";
  for (size_t i = 0; i < values.size(); i++) out += (i ? "," : "") + values[i];
  return out + "]";
}
template <class T> std::string to_json(const std::vector<T>& v) {
  std::string out = "[";
  for (size_t i = 0; i < v.size(); i++) { if (i) out += ","; out += to_json(static_cast<T>(v[i])); }
  return out + "]";
}
template <class M> std::string map_json(const M& m) {
  std::string out = "{";
  bool first = true;
  for (const auto& [k, v] : m) { if (!first) out += ","; first = false; out += quote(k) + ":" + to_json(v); }
  return out + "}";
}
template <class T> std::string to_json(const std::unordered_map<std::string, T>& m) { return map_json(m); }
template <class T> std::string to_json(const std::map<std::string, T>& m) { return map_json(m); }

using Call = std::string (*)(const std::vector<Json>&);

/** Runs one test with fd 1 and 2 pointed at a scratch file; the printed text comes back capped. */
inline std::string captured(int fd) {
  std::string text;
  lseek(fd, 0, SEEK_SET);
  char buf[4097];
  ssize_t n = ::read(fd, buf, 4097);
  if (n > 0) text.assign(buf, static_cast<size_t>(n));
  if (text.size() > 4096) text = text.substr(0, 4096) + "\n… (output cut)";
  return text;
}

inline int run(Call call) {
  std::ios::sync_with_stdio(true);
  std::string input((std::istreambuf_iterator<char>(std::cin)), std::istreambuf_iterator<char>());
  Reader reader{input};
  Json config = reader.value();
  const char* nonce = std::getenv("NONCE");
  FILE* protocol = fdopen(dup(1), "w");
  int savedOut = dup(1), savedErr = dup(2);
  const Json* tests = field(config, "tests");
  for (size_t i = 0; tests && i < tests->items.size(); i++) {
    int scratch = open("/tmp/harness-output", O_RDWR | O_CREAT | O_TRUNC, 0600);
    std::fflush(stdout); std::cout.flush();
    dup2(scratch, 1); dup2(scratch, 2);
    std::string value, error;
    auto start = std::chrono::steady_clock::now();
    try {
      value = call(tests->items[i].items);
    } catch (const NodeLimit& e) {
      error = e.what();
    } catch (const std::exception& e) {
      error = std::string("exception: ") + e.what();
    } catch (...) {
      error = "an exception was thrown";
    }
    double ms = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - start).count();
    std::cout.flush(); std::cerr.flush(); std::fflush(stdout); std::fflush(stderr);
    dup2(savedOut, 1); dup2(savedErr, 2);
    std::string printed = captured(scratch);
    close(scratch);
    std::string line = "{\"i\":" + std::to_string(i) + ",\"stdout\":" + quote(printed) + ",\"ms\":" + to_json(std::round(ms * 1000) / 1000);
    line += error.empty() ? ",\"error\":null,\"value\":" + value : ",\"error\":" + quote(error);
    std::fprintf(protocol, "@@%s %s}\n", nonce ? nonce : "", line.c_str());
    std::fflush(protocol);
  }
  return 0;
}

}  // namespace ipharness
