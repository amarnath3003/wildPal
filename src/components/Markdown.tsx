// Tiny dependency-free markdown renderer for agent/chat text: bold, italic,
// inline code, bullet/numbered lists, headings, paragraphs. Plain prose with
// no markdown syntax renders exactly like a normal <Text>.
import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { theme } from '../theme';

interface InlineToken {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

const INLINE_RE = /(\*\*.+?\*\*|`.+?`|\*[^*\n]+?\*|_[^_\n]+?_)/g;

function tokenizeInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  INLINE_RE.lastIndex = 0;
  while ((match = INLINE_RE.exec(line))) {
    if (match.index > lastIndex) tokens.push({ text: line.slice(lastIndex, match.index) });
    const m = match[0];
    if (m.startsWith('**')) tokens.push({ text: m.slice(2, -2), bold: true });
    else if (m.startsWith('`')) tokens.push({ text: m.slice(1, -1), code: true });
    else tokens.push({ text: m.slice(1, -1), italic: true });
    lastIndex = INLINE_RE.lastIndex;
  }
  if (lastIndex < line.length) tokens.push({ text: line.slice(lastIndex) });
  return tokens;
}

function Inline(props: { text: string; color: string; codeBg: string }) {
  const tokens = tokenizeInline(props.text);
  return (
    <>
      {tokens.map((t, i) => (
        <Text
          key={i}
          style={[
            { color: props.color },
            t.bold && styles.bold,
            t.italic && styles.italic,
            t.code && [styles.code, { backgroundColor: props.codeBg }],
          ]}
        >
          {t.text}
        </Text>
      ))}
    </>
  );
}

export function MarkdownText(props: {
  children: string;
  tone?: 'onDark' | 'onLight';
  style?: StyleProp<TextStyle>;
}) {
  const onLight = props.tone === 'onLight';
  const color = onLight ? theme.colors.bgAlt : theme.colors.text;
  const accentColor = onLight ? theme.colors.bgAlt : theme.colors.accent;
  const codeBg = onLight ? 'rgba(9, 9, 9, 0.12)' : 'rgba(255, 255, 255, 0.09)';

  const lines = props.children.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let paraBuffer: string[] = [];
  let listBuffer: { ordered: boolean; text: string }[] = [];

  const flushPara = () => {
    if (paraBuffer.length === 0) return;
    const text = paraBuffer.join(' ');
    blocks.push(
      <Text key={`p-${blocks.length}`} style={[styles.paragraph, props.style]}>
        <Inline text={text} color={color} codeBg={codeBg} />
      </Text>
    );
    paraBuffer = [];
  };
  const flushList = () => {
    if (listBuffer.length === 0) return;
    blocks.push(
      <View key={`l-${blocks.length}`} style={styles.list}>
        {listBuffer.map((item, idx) => (
          <View key={idx} style={styles.listRow}>
            <Text style={[styles.listMarker, { color: accentColor }]}>
              {item.ordered ? `${idx + 1}.` : '•'}
            </Text>
            <Text style={[styles.paragraph, styles.listText]}>
              <Inline text={item.text} color={color} codeBg={codeBg} />
            </Text>
          </View>
        ))}
      </View>
    );
    listBuffer = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (line === '') {
      flushPara();
      flushList();
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+\.\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      flushList();
      blocks.push(
        <Text key={`h-${blocks.length}`} style={[styles.heading, { color: accentColor }]}>
          <Inline text={heading[2]} color={accentColor} codeBg={codeBg} />
        </Text>
      );
    } else if (bullet) {
      flushPara();
      listBuffer.push({ ordered: false, text: bullet[1] });
    } else if (numbered) {
      flushPara();
      listBuffer.push({ ordered: true, text: numbered[1] });
    } else {
      flushList();
      paraBuffer.push(line);
    }
  }
  flushPara();
  flushList();

  return <View>{blocks}</View>;
}

const styles = StyleSheet.create({
  paragraph: {
    fontSize: theme.font.size.sm,
    lineHeight: 20,
    marginBottom: 4,
  },
  heading: {
    fontSize: theme.font.size.md,
    fontWeight: '800',
    marginTop: 2,
    marginBottom: 6,
  },
  list: {
    marginBottom: 4,
  },
  listRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 3,
  },
  listMarker: {
    fontSize: theme.font.size.sm,
    fontWeight: '800',
    width: 14,
  },
  listText: {
    flex: 1,
    marginBottom: 0,
  },
  bold: { fontWeight: '800' },
  italic: { fontStyle: 'italic' },
  code: {
    fontFamily: theme.font.mono,
    fontSize: theme.font.size.xs,
    paddingHorizontal: 3,
    borderRadius: 3,
  },
});
