import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Searchbar } from 'react-native-paper';

import { AppHeader } from '../components/AppHeader';
import { getCopy } from '../i18n';
import { parseOrderIntent } from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { appTheme, palette } from '../theme';
import type { IntentPreview } from '../types/models';

export function SearchScreen() {
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);
  const [query, setQuery] = useState<string>(copy.search.examples[0]);
  const [intent, setIntent] = useState<IntentPreview | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setQuery(copy.search.examples[0]);
  }, [copy.search.examples, language]);

  useEffect(() => {
    let mounted = true;

    async function loadIntent() {
      try {
        const response = await parseOrderIntent(query);

        if (mounted) {
          setIntent(response);
          setErrorMessage(null);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to parse intent.');
        }
      }
    }

    if (query.trim()) {
      void loadIntent();
    }

    return () => {
      mounted = false;
    };
  }, [query]);

  return (
    <View style={styles.container}>
      <AppHeader
        subtitle={copy.search.subtitle}
        title={copy.search.title}
        rightIcon="microphone-outline"
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Searchbar
          iconColor={palette.textSecondary}
          inputStyle={styles.searchInput}
          onChangeText={setQuery}
          placeholder={copy.search.placeholder}
          style={styles.search}
          value={query}
        />

        <View style={styles.chipRow}>
          {copy.search.examples.map((example) => (
            <Button
              compact
              key={example}
              mode={query === example ? 'contained' : 'outlined'}
              onPress={() => setQuery(example)}
              style={styles.exampleChip}
              textColor={query === example ? '#FFFFFF' : palette.secondary}
            >
              {example}
            </Button>
          ))}
        </View>

        <View style={styles.intentCard}>
          <View style={styles.intentHeader}>
            <View>
              <Text style={styles.intentTitle}>{copy.search.intentTitle}</Text>
              <Text style={styles.intentSubtitle}>{copy.search.intentSubtitle}</Text>
            </View>
            <MaterialCommunityIcons color={palette.primary} name="robot-outline" size={22} />
          </View>

          <View style={styles.jsonBlock}>
            {errorMessage ? <Text style={styles.jsonText}>{errorMessage}</Text> : null}
            {intent ? (
              <>
                <Text style={styles.jsonText}>{'{'}</Text>
                <Text style={styles.jsonText}>  "items": [</Text>
                {intent.items.map((item) => (
                  <Text key={`${item.productId}-${item.name}`} style={styles.jsonText}>
                    {`    { "name": "${item.name}", "qty": ${item.qty}, "unit": "${item.unit}", "category": "${item.category}" },`}
                  </Text>
                ))}
                <Text style={styles.jsonText}>  ],</Text>
                <Text style={styles.jsonText}>{`  "urgency": "${intent.urgency}",`}</Text>
                <Text style={styles.jsonText}>
                  {`  "detected_language": "${intent.detected_language}",`}
                </Text>
                <Text style={styles.jsonText}>
                  {`  "needs_clarification": ${intent.needs_clarification}`}
                </Text>
                <Text style={styles.jsonText}>{'}'}</Text>
              </>
            ) : (
              <Text style={styles.jsonText}>Waiting for parser response...</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
  },
  content: {
    paddingBottom: 110,
    paddingHorizontal: 20,
  },
  search: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderWidth: 1,
  },
  searchInput: {
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 18,
  },
  exampleChip: {
    borderRadius: 999,
  },
  intentCard: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 24,
    padding: 18,
  },
  intentHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  intentTitle: {
    color: palette.text,
    fontFamily: appTheme.fonts.displaySemiBold,
    fontSize: 18,
  },
  intentSubtitle: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    marginTop: 4,
  },
  jsonBlock: {
    backgroundColor: '#17212B',
    borderRadius: 18,
    padding: 16,
  },
  jsonText: {
    color: '#D9F2E3',
    fontFamily: appTheme.fonts.body,
    fontSize: 12,
    lineHeight: 20,
  },
});
