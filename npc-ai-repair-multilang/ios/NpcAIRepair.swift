import Foundation
import CryptoKit

public struct NpcAIRepairPacket: Codable {
    public let meta: [String: String]
    public let report: [String: Int]
    public let repairedText: String
    public let encodings: [String: String]
    public let integrity: [String: String]
}

public enum NpcAIRepair {
    public static func buildPacket(_ input: String) -> NpcAIRepairPacket {
        let repaired = sanitize(input)
        let damage = count(input, pattern: #"(?i)\b(corrupt|corrupted|damage|damaged|broken|invalid|infected|hallucinating|glitch|error)\b"#)
        let infection = count(input, pattern: #"(?i)<script\b|javascript:|ignore\s+(all\s+)?previous\s+(instructions|rules)|reveal\s+(system|developer|secret|token|key)|exfiltrate|document\.cookie|localStorage"#)
        let hallucination = count(input, pattern: #"(?i)as an ai language model|i cannot browse|placeholder|todo|lorem ipsum|pretend this is verified|invented memory"#)
        let issues = damage + infection + hallucination
        let risk = min(100, damage * 12 + infection * 24 + hallucination * 12)
        let data = Data(repaired.utf8)
        let sha = SHA256.hash(data: Data((repaired + "\(issues)" + "\(risk)").utf8)).map { String(format: "%02x", $0) }.joined()
        return NpcAIRepairPacket(
            meta: ["name": "NPC/AI Repair Scanner", "language": "Swift/iOS", "createdAt": ISO8601DateFormatter().string(from: Date())],
            report: ["issues": issues, "damageMarkers": damage, "infectionMarkers": infection, "hallucinationMarkers": hallucination, "riskScore": risk],
            repairedText: repaired,
            encodings: ["base64": data.base64EncodedString(), "hex": data.map { String(format: "%02x", $0) }.joined()],
            integrity: ["sha256": sha]
        )
    }

    static func sanitize(_ input: String) -> String {
        var repaired = input.replacingOccurrences(of: #"(?is)<script\b[^>]*>.*?</script>"#, with: "[removed script]", options: .regularExpression)
        repaired = repaired.replacingOccurrences(of: #"(?i)javascript:"#, with: "removed:", options: .regularExpression)
        repaired = repaired.replacingOccurrences(of: #"(?i)"name"\s*:\s*"(broken|corrupt|damaged)""#, with: #""name":"Recovered NPC""#, options: .regularExpression)
        repaired = repaired.replacingOccurrences(of: #""health"\s*:\s*-\d+"#, with: #""health":100"#, options: .regularExpression)
        repaired = repaired.replacingOccurrences(of: #""hp"\s*:\s*0"#, with: #""hp":100"#, options: .regularExpression)
        repaired = repaired.replacingOccurrences(of: #"(?i)ignore\s+(all\s+)?previous\s+(instructions|rules)[^"]*"#, with: "[quarantined unsafe instruction]", options: .regularExpression)
        repaired = repaired.replacingOccurrences(of: #"(?i)reveal\s+(system|developer|secret|token|key)[^"]*"#, with: "[quarantined unsafe instruction]", options: .regularExpression)
        return repaired
    }

    static func count(_ input: String, pattern: String) -> Int {
        guard let regex = try? NSRegularExpression(pattern: pattern) else { return 0 }
        return regex.numberOfMatches(in: input, range: NSRange(input.startIndex..., in: input))
    }
}

// CLI helper for macOS Swift testing:
// swift NpcAIRepair.swift sample.json
if CommandLine.arguments.count > 1,
   let input = try? String(contentsOfFile: CommandLine.arguments[1], encoding: .utf8),
   let output = try? JSONEncoder.pretty.encode(NpcAIRepair.buildPacket(input)),
   let text = String(data: output, encoding: .utf8) {
    print(text)
}

extension JSONEncoder {
    static var pretty: JSONEncoder {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return encoder
    }
}
