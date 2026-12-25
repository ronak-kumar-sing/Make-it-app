import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { deleteApiKey, getSavedApiKey, saveApiKey } from '../services/apiKey';

/** Lets people use the AI features with their own key, so none ships in the app. */
export default function ApiKeySection() {
  const { theme } = useTheme();
  const [input, setInput] = useState('');
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    getSavedApiKey().then((key) => setHasKey(Boolean(key)));
  }, []);

  const save = async () => {
    if (!input.trim()) return;
    try {
      await saveApiKey(input);
      setInput('');
      setHasKey(true);
    } catch {
      Alert.alert('Error', 'The key could not be saved on this device.');
    }
  };

  const remove = async () => {
    await deleteApiKey();
    setHasKey(false);
  };

  return (
    <View style={[styles.section, { backgroundColor: theme.card }]}>
      <Text style={[styles.title, { color: theme.text }]}>AI Features</Text>
      <Text style={{ color: theme.textSecondary }}>
        {hasKey
          ? 'A Gemini API key is saved on this device.'
          : 'Study resources and flashcards need your own Gemini API key. It is stored only on this device.'}
      </Text>
      <TextInput
        style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        value={input}
        onChangeText={setInput}
        placeholder={hasKey ? 'Paste a new key to replace it' : 'Paste your Gemini API key'}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Gemini API key"
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
      />
      <View style={styles.row}>
        <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={save}>
          <Text style={{ color: theme.buttonText }}>Save key</Text>
        </TouchableOpacity>
        {hasKey && (
          <TouchableOpacity style={styles.button} onPress={remove}>
            <Text style={{ color: theme.danger }}>Remove key</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.button} onPress={() => Linking.openURL('https://aistudio.google.com/apikey')}>
          <Text style={{ color: theme.primary }}>Get a key</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginHorizontal: 16, marginBottom: 8, borderRadius: 8, padding: 16 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 8 },
});
