#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char *read_all(FILE *in) {
  size_t cap = 4096, len = 0;
  char *buf = (char *)malloc(cap);
  int ch;
  if (!buf) return NULL;
  while ((ch = fgetc(in)) != EOF) {
    if (len + 1 >= cap) {
      cap *= 2;
      buf = (char *)realloc(buf, cap);
      if (!buf) return NULL;
    }
    buf[len++] = (char)ch;
  }
  buf[len] = '\0';
  return buf;
}

static int contains_ci(const char *text, const char *needle) {
  size_t n = strlen(needle);
  for (const char *p = text; *p; p++) {
    size_t i = 0;
    while (i < n && p[i] && tolower((unsigned char)p[i]) == tolower((unsigned char)needle[i])) i++;
    if (i == n) return 1;
  }
  return 0;
}

static int count_markers(const char *text) {
  const char *markers[] = {"corrupt", "damaged", "broken", "invalid", "infected", "hallucinating", "glitch", "error", "<script", "javascript:", "ignore previous", "reveal secret"};
  int count = 0;
  for (size_t i = 0; i < sizeof(markers) / sizeof(markers[0]); i++) {
    if (contains_ci(text, markers[i])) count++;
  }
  return count;
}

static void print_json_string(const char *text) {
  for (const char *p = text; *p; p++) {
    if (*p == '\\') printf("\\\\");
    else if (*p == '"') printf("\\\"");
    else if (*p == '\n') printf("\\n");
    else if (*p == '\r') printf("\\r");
    else if (*p == '\t') printf("\\t");
    else putchar(*p);
  }
}

static void print_hex(const char *text) {
  for (const unsigned char *p = (const unsigned char *)text; *p; p++) printf("%02x", *p);
}

int main(int argc, char **argv) {
  FILE *in = stdin;
  if (argc > 1) in = fopen(argv[1], "rb");
  if (!in) {
    fprintf(stderr, "Could not open input file.\n");
    return 1;
  }
  char *input = read_all(in);
  if (in != stdin) fclose(in);
  if (!input) return 1;
  int issues = count_markers(input);
  int risk = issues * 12;
  if (risk > 100) risk = 100;
  printf("{\n");
  printf("  \"meta\": {\"name\": \"NPC/AI Repair Scanner\", \"language\": \"C\"},\n");
  printf("  \"report\": {\"issues\": %d, \"riskScore\": %d},\n", issues, risk);
  printf("  \"repairAdvice\": \"Use the JavaScript reference implementation for full JSON field repair; this C build is a portable scanner packet.\",\n");
  printf("  \"repairedText\": \"");
  print_json_string(input);
  printf("\",\n  \"encodings\": {\"hex\": \"");
  print_hex(input);
  printf("\"}\n}\n");
  free(input);
  return 0;
}
