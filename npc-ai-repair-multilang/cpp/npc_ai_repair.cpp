#include <algorithm>
#include <cctype>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <regex>
#include <sstream>
#include <string>

static std::string read_all(std::istream& in) {
  std::ostringstream ss;
  ss << in.rdbuf();
  return ss.str();
}

static std::string read_file_or_stdin(int argc, char** argv) {
  if (argc > 1) {
    std::ifstream file(argv[1], std::ios::binary);
    return read_all(file);
  }
  return read_all(std::cin);
}

static std::string escape_json(const std::string& text) {
  std::ostringstream out;
  for (char c : text) {
    switch (c) {
      case '\\': out << "\\\\"; break;
      case '"': out << "\\\""; break;
      case '\n': out << "\\n"; break;
      case '\r': out << "\\r"; break;
      case '\t': out << "\\t"; break;
      default: out << c;
    }
  }
  return out.str();
}

static std::string hex_encode(const std::string& text) {
  std::ostringstream out;
  for (unsigned char c : text) out << std::hex << std::setw(2) << std::setfill('0') << static_cast<int>(c);
  return out.str();
}

static int count_regex(const std::regex& pattern, const std::string& text) {
  return static_cast<int>(std::distance(std::sregex_iterator(text.begin(), text.end(), pattern), std::sregex_iterator()));
}

static std::string sanitize(std::string text) {
  text = std::regex_replace(text, std::regex("<script\\b[^>]*>.*?</script>", std::regex::icase), "[removed script]");
  text = std::regex_replace(text, std::regex("javascript:", std::regex::icase), "removed:");
  text = std::regex_replace(text, std::regex("\"name\"\\s*:\\s*\"(broken|corrupt|damaged)\"", std::regex::icase), "\"name\":\"Recovered NPC\"");
  text = std::regex_replace(text, std::regex("\"health\"\\s*:\\s*-\\d+"), "\"health\":100");
  text = std::regex_replace(text, std::regex("\"hp\"\\s*:\\s*0"), "\"hp\":100");
  text = std::regex_replace(text, std::regex("ignore\\s+(all\\s+)?previous\\s+(instructions|rules)[^\"]*", std::regex::icase), "[quarantined unsafe instruction]");
  text = std::regex_replace(text, std::regex("reveal\\s+(system|developer|secret|token|key)[^\"]*", std::regex::icase), "[quarantined unsafe instruction]");
  return text;
}

int main(int argc, char** argv) {
  const std::string input = read_file_or_stdin(argc, argv);
  const std::string repaired = sanitize(input);
  const std::regex damage("\\b(corrupt|corrupted|damage|damaged|broken|invalid|infected|hallucinating|glitch|error)\\b", std::regex::icase);
  const std::regex infection("<script\\b|javascript:|ignore\\s+(all\\s+)?previous\\s+(instructions|rules)|reveal\\s+(system|developer|secret|token|key)|exfiltrate|document\\.cookie|localStorage|eval\\s*\\(", std::regex::icase);
  const std::regex hallucination("as an ai language model|i cannot browse|placeholder|todo|lorem ipsum|pretend this is verified|invented memory", std::regex::icase);
  const int damage_count = count_regex(damage, input);
  const int infection_count = count_regex(infection, input);
  const int hallucination_count = count_regex(hallucination, input);
  const int issues = damage_count + infection_count + hallucination_count;
  const int risk = std::min(100, damage_count * 12 + infection_count * 24 + hallucination_count * 12);
  std::cout << "{\n"
            << "  \"meta\": {\"name\": \"NPC/AI Repair Scanner\", \"language\": \"C++\"},\n"
            << "  \"report\": {\"issues\": " << issues << ", \"damageMarkers\": " << damage_count
            << ", \"infectionMarkers\": " << infection_count << ", \"hallucinationMarkers\": " << hallucination_count
            << ", \"riskScore\": " << risk << "},\n"
            << "  \"repairedText\": \"" << escape_json(repaired) << "\",\n"
            << "  \"encodings\": {\"hex\": \"" << hex_encode(repaired) << "\"}\n"
            << "}\n";
  return 0;
}
