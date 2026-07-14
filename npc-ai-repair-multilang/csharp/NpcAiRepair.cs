using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

public static class NpcAiRepair
{
    static readonly Regex Damage = new Regex(@"\b(corrupt|corrupted|damage|damaged|broken|invalid|infected|hallucinating|glitch|error)\b", RegexOptions.IgnoreCase);
    static readonly Regex Infection = new Regex(@"<script\b|javascript:|ignore\s+(all\s+)?previous\s+(instructions|rules)|reveal\s+(system|developer|secret|token|key)|exfiltrate|document\.cookie|localStorage|eval\s*\(", RegexOptions.IgnoreCase);
    static readonly Regex Hallucination = new Regex(@"as an ai language model|i cannot browse|placeholder|todo|lorem ipsum|pretend this is verified|invented memory", RegexOptions.IgnoreCase);

    public static void Main(string[] args)
    {
        string input = args.Length > 0 ? File.ReadAllText(args[0]) : Console.In.ReadToEnd();
        Console.WriteLine(BuildPacket(input));
    }

    static string BuildPacket(string input)
    {
        string repaired = Sanitize(input);
        int damage = Damage.Matches(input).Count;
        int infection = Infection.Matches(input).Count;
        int hallucination = Hallucination.Matches(input).Count;
        int issues = damage + infection + hallucination;
        int risk = Math.Min(100, damage * 12 + infection * 24 + hallucination * 12);
        string base64 = Convert.ToBase64String(Encoding.UTF8.GetBytes(repaired));
        string hex = ToHex(Encoding.UTF8.GetBytes(repaired));
        string sha = Sha256(repaired + issues + risk);

        return "{\n" +
            "  \"meta\": {\"name\": \"NPC/AI Repair Scanner\", \"language\": \"C#\", \"createdAt\": \"" + DateTimeOffset.UtcNow.ToString("o") + "\"},\n" +
            "  \"report\": {\"issues\": " + issues + ", \"damageMarkers\": " + damage + ", \"infectionMarkers\": " + infection + ", \"hallucinationMarkers\": " + hallucination + ", \"riskScore\": " + risk + "},\n" +
            "  \"repairedText\": \"" + Escape(repaired) + "\",\n" +
            "  \"encodings\": {\"base64\": \"" + base64 + "\", \"hex\": \"" + hex + "\"},\n" +
            "  \"integrity\": {\"sha256\": \"" + sha + "\"}\n" +
            "}";
    }

    static string Sanitize(string input)
    {
        string repaired = Regex.Replace(input, @"<script\b[^>]*>.*?</script>", "[removed script]", RegexOptions.IgnoreCase | RegexOptions.Singleline);
        repaired = Regex.Replace(repaired, @"javascript:", "removed:", RegexOptions.IgnoreCase);
        repaired = Regex.Replace(repaired, @"""name""\s*:\s*""(broken|corrupt|damaged)""", @"""name"":""Recovered NPC""", RegexOptions.IgnoreCase);
        repaired = Regex.Replace(repaired, @"""health""\s*:\s*-\d+", @"""health"":100");
        repaired = Regex.Replace(repaired, @"""hp""\s*:\s*0", @"""hp"":100");
        if (Infection.IsMatch(input))
        {
            repaired = Regex.Replace(repaired, @"ignore\s+(all\s+)?previous\s+(instructions|rules)[^""]*", "[quarantined unsafe instruction]", RegexOptions.IgnoreCase);
            repaired = Regex.Replace(repaired, @"reveal\s+(system|developer|secret|token|key)[^""]*", "[quarantined unsafe instruction]", RegexOptions.IgnoreCase);
        }
        return repaired;
    }

    static string Escape(string value) => value.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", "\\r").Replace("\n", "\\n");
    static string ToHex(byte[] bytes) => BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant();
    static string Sha256(string value) => ToHex(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
