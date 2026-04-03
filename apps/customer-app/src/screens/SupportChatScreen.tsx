import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppHeader } from '../components/AppHeader';
import { getCopy } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { getSupportReply } from '../services/api';
import { usePreferencesStore } from '../store/preferencesStore';
import { appTheme, palette } from '../theme';
import type { ChatMessage } from '../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'SupportChat'>;

export function SupportChatScreen({ navigation }: Props) {
  const language = usePreferencesStore((state) => state.language);
  const copy = getCopy(language);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(
    copy.support.messages.map((message, index) => ({
      id: `message-${index}`,
      sender: index === 1 ? 'user' : 'agent',
      text: message,
      timestamp: index === 0 ? '2:08 PM' : '2:09 PM',
    })),
  );

  async function sendMessage(message: string) {
    const trimmed = message.trim();

    if (!trimmed) {
      return;
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: 'Now',
    };

    setMessages((current) => [...current, userMessage]);
    setDraft('');

    try {
      const reply = await getSupportReply(trimmed);

      setMessages((current) => [
        ...current,
        {
          id: `agent-${Date.now()}`,
          sender: 'agent',
          text: reply.response,
          timestamp: 'Now',
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `agent-error-${Date.now()}`,
          sender: 'agent',
          text: error instanceof Error ? error.message : 'Unable to connect to support.',
          timestamp: 'Now',
        },
      ]);
    }
  }

  return (
    <View style={styles.container}>
      <AppHeader
        onBackPress={() => navigation.goBack()}
        rightIcon="headset"
        showBack
        subtitle={copy.support.subtitle}
        title={copy.support.title}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageBubble,
              message.sender === 'user' ? styles.userBubble : styles.agentBubble,
            ]}
          >
            <Text style={[styles.messageText, message.sender === 'user' && styles.userText]}>
              {message.text}
            </Text>
            <Text
              style={[styles.timestamp, message.sender === 'user' && styles.userTimestamp]}
            >
              {message.timestamp}
            </Text>
          </View>
        ))}

        <View style={styles.quickActions}>
          {copy.support.quickActions.map((action) => (
            <Pressable key={action} onPress={() => void sendMessage(action)} style={styles.actionChip}>
              <Text style={styles.actionChipText}>{action}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View style={styles.composer}>
        <TextInput
          onChangeText={setDraft}
          placeholder={copy.support.composerPlaceholder}
          placeholderTextColor={palette.textSecondary}
          style={styles.composerInput}
          value={draft}
        />
        <Pressable onPress={() => void sendMessage(draft)} style={styles.sendButton}>
          <MaterialCommunityIcons color="#FFFFFF" name="send" size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: palette.background,
    flex: 1,
  },
  content: {
    paddingBottom: 120,
    paddingHorizontal: 20,
  },
  messageBubble: {
    borderRadius: 22,
    marginBottom: 12,
    maxWidth: '82%',
    padding: 14,
  },
  agentBubble: {
    alignSelf: 'flex-start',
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderWidth: 1,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: palette.secondary,
  },
  messageText: {
    color: palette.text,
    fontFamily: appTheme.fonts.body,
    fontSize: 14,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  timestamp: {
    color: palette.textSecondary,
    fontFamily: appTheme.fonts.body,
    fontSize: 11,
    marginTop: 8,
  },
  userTimestamp: {
    color: '#DFF3E5',
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  actionChip: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  actionChipText: {
    color: palette.secondary,
    fontFamily: appTheme.fonts.bodyMedium,
    fontSize: 12,
  },
  composer: {
    alignItems: 'center',
    backgroundColor: palette.background,
    borderTopColor: palette.border,
    borderTopWidth: 1,
    bottom: 0,
    flexDirection: 'row',
    gap: 12,
    left: 0,
    padding: 16,
    position: 'absolute',
    right: 0,
  },
  composerInput: {
    backgroundColor: palette.card,
    borderColor: palette.border,
    borderRadius: 999,
    borderWidth: 1,
    color: palette.text,
    flex: 1,
    fontFamily: appTheme.fonts.body,
    fontSize: 13,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: palette.primary,
    borderRadius: 999,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
});
