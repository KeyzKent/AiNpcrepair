import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.regex.Pattern;

public class NpcAiRepair {
  private static final Pattern DAMAGE = Pattern.compile("(?i)\\b(corrupt|corrupted|damage|damaged|broken|invalid|infected|hallucinating|glitch|error)\\b");
  private static final Pattern INFECTION = Pattern.compile("(?i)<script\\b|javascript:|ignore\\s+(all\\s+)?previous\\s+(instructions|rules)|reveal\\s+(system|developer|secret|token|key)|exfiltrate|document\\.cookie|localStorage|eval\\s*\\(");
  private static final Pattern HALLUCINATION = Pattern.compile("(?i)as an ai language model|i cannot browse|placeholder|todo|lorem ipsum|pretend this is verified|invented memory");

  public static void main(String[] args) throws Exception {
    String input = args.length > 0
      ? Files.readString(Path.of(args[0]), StandardCharsets.UTF_8)
      : new String(System.in.readAllBytes(), StandardCharsets.UTF_8);
    System.out.println(buildPacket(input));
  }

  static String buildPacket(String input) throws Exception {
    String repaired = sanitize(input);
    int damage = count(DAMAGE, input);
    int infection = count(INFECTION, input);
    int hallucination = count(HALLUCINATION, input);
    int issues = damage + infection + hallucination;
    int risk = Math.min(100, damage * 12 + infection * 24 + hallucination * 12);
    String now = Instant.now().toString();
    String json = escape(repaired);
    String base64 = Base64.getEncoder().encodeToString(repaired.getBytes(StandardCharsets.UTF_8));
    String hex = toHex(repaired.getBytes(StandardCharsets.UTF_8));
    String sha = sha256(repaired + issues + risk);
    return "{\n" +
      "  \"meta\": {\"name\": \"NPC/AI Repair Scanner\", \"language\": \"Java\", \"createdAt\": \"" + now + "\"},\n" +
      "  \"report\": {\"issues\": " + issues + ", \"damageMarkers\": " + damage + ", \"infectionMarkers\": " + infection + ", \"hallucinationMarkers\": " + hallucination + ", \"riskScore\": " + risk + "},\n" +
      "  \"repairedText\": \"" + json + "\",\n" +
      "  \"encodings\": {\"base64\": \"" + base64 + "\", \"hex\": \"" + hex + "\"},\n" +
      "  \"integrity\": {\"sha256\": \"" + sha + "\"}\n" +
      "}";
  }

  static String sanitize(String input) {
    String repaired = input.replaceAll("(?is)<script\\b[^>]*>.*?</script>", "[removed script]");
    repaired = repaired.replaceAll("(?i)javascript:", "removed:");
    if (INFECTION.matcher(input).find()) {
      repaired = repaired.replaceAll("(?i)ignore\\s+(all\\s+)?previous\\s+(instructions|rules)[^\"]*", "[quarantined unsafe instruction]");
      repaired = repaired.replaceAll("(?i)reveal\\s+(system|developer|secret|token|key)[^\"]*", "[quarantined unsafe instruction]");
    }
    repaired = repaired.replaceAll("(?i)\"name\"\\s*:\\s*\"(broken|corrupt|damaged)\"", "\"name\":\"Recovered NPC\"");
    repaired = repaired.replaceAll("\"health\"\\s*:\\s*-\\d+", "\"health\":100");
    repaired = repaired.replaceAll("\"hp\"\\s*:\\s*0", "\"hp\":100");
    return repaired;
  }

  static int count(Pattern pattern, String input) {
    int count = 0;
    var matcher = pattern.matcher(input);
    while (matcher.find()) count++;
    return count;
  }

  static String escape(String value) {
    return value.replace("\\", "\\\\").replace("\"", "\\\"").replace("\r", "\\r").replace("\n", "\\n");
  }

  static String toHex(byte[] bytes) {
    StringBuilder out = new StringBuilder();
    for (byte b : bytes) out.append(String.format("%02x", b & 0xff));
    return out.toString();
  }

  static String sha256(String value) throws Exception {
    MessageDigest digest = MessageDigest.getInstance("SHA-256");
    return toHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
  }
}
