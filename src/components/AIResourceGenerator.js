import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { generateFlashcards, generateStudyResources } from '../services/gemini';

const toNote = (resource, topic) => ({
  title: resource.title,
  description: resource.description,
  content: resource.keyPoints.map((point) => `• ${point}`).join('\n'),
  type: 'note',
  subject: topic,
});

const AIResourceGenerator = ({ visible, onClose, onSaveResource }) => {
  const { theme } = useTheme();
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedResources, setGeneratedResources] = useState([]);
  const [selectedResource, setSelectedResource] = useState(null);
  const [step, setStep] = useState('input'); // 'input', 'results', 'detail'

  const generateResources = async () => {
    if (!topic.trim()) {
      Alert.alert('Please enter a study topic');
      return;
    }

    setGenerating(true);
    try {
      setGeneratedResources(await generateStudyResources(topic));
      setStep('results');
    } catch (error) {
      Alert.alert('Could not generate resources', error.message);
    } finally {
      setGenerating(false);
    }
  };

  // View details of a selected resource
  const viewResourceDetails = (resource) => {
    setSelectedResource(resource);
    setStep('detail');
  };

  const saveResource = (resource) => {
    onSaveResource(toNote(resource, topic));
    Alert.alert('Saved', 'Added to your study resources.');
  };

  const saveAllResources = () => {
    generatedResources.forEach((resource) => onSaveResource(toNote(resource, topic)));
    Alert.alert('Saved', `${generatedResources.length} notes added to your study resources.`);
  };

  // Reset and close the generator
  const handleClose = () => {
    setTopic('');
    setGeneratedResources([]);
    setSelectedResource(null);
    setStep('input');
    onClose();
  };

  const convertToFlashcards = async (resource) => {
    setGenerating(true);
    try {
      const flashcards = await generateFlashcards(resource.title);
      onSaveResource({
        title: `Flashcards: ${resource.title}`,
        description: `Flashcards for studying ${resource.title}`,
        content: flashcards.map((card) => `Q: ${card.front}\nA: ${card.back}`).join('\n\n'),
        type: 'note',
        subject: topic,
      });
      Alert.alert('Saved', 'Flashcards added to your study resources.');
    } catch (error) {
      Alert.alert('Could not create flashcards', error.message);
    } finally {
      setGenerating(false);
    }
  };

  // Render the input screen
  const renderInputScreen = () => (
    <View style={styles.inputContainer}>
      <Text style={[styles.title, { color: theme.text }]}>AI Study Resource Generator</Text>
      <Text style={[styles.description, { color: theme.textSecondary }]}>
        Enter a study topic and let AI generate helpful study resources for you!
      </Text>

      <TextInput
        style={[styles.input, {
          backgroundColor: theme.background,
          color: theme.text,
          borderColor: theme.border
        }]}
        placeholder="Enter a study topic or subject (e.g., Photosynthesis)"
        placeholderTextColor={theme.textSecondary}
        value={topic}
        onChangeText={setTopic}
      />

      <TouchableOpacity
        style={[styles.generateButton, { backgroundColor: theme.primary }]}
        onPress={generateResources}
        disabled={generating}
      >
        {generating ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="sparkles-outline" size={20} color="#FFFFFF" />
            <Text style={styles.generateButtonText}>Generate Resources</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  // Render the results screen
  const renderResultsScreen = () => (
    <ScrollView style={[styles.resultsContainer, { backgroundColor: theme.background }]}>
      {/* Header section */}
      <View style={styles.resultsHeader}>
        <Text style={[styles.title, { color: theme.text }]}>Study Resources</Text>
        <View style={[styles.topicBadgeLarge, { backgroundColor: theme.primary }]}>
          <Text style={styles.topicBadgeText}>{topic}</Text>
        </View>
      </View>

      {/* Resources list */}
      <View style={styles.resourcesSection}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Available Resources</Text>
        <View style={styles.resourceListContainer}>
          {generatedResources.map((resource, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.resourceCard, { backgroundColor: theme.card }]}
              onPress={() => viewResourceDetails(resource)}
            >
              <View style={styles.resourceCardContent}>
                <View style={[styles.resourceNumber, { backgroundColor: theme.primaryLight }]}>
                  <Text style={[styles.resourceNumberText, { color: theme.primary }]}>{index + 1}</Text>
                </View>
                <View style={styles.resourceItemContent}>
                  <Text style={[styles.resourceItemTitle, { color: theme.text }]}>{resource.title}</Text>
                  <Text style={[styles.resourceItemDescription, { color: theme.textSecondary }]} numberOfLines={2}>
                    {resource.description}
                  </Text>
                  <Text style={[styles.viewDetailsText, { color: theme.primary }]}>View details</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.primary} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.resultsActionsContainer}>
        <TouchableOpacity
          style={[styles.primaryActionButton, { backgroundColor: theme.primary }]}
          onPress={saveAllResources}
        >
          <Ionicons name="download-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryActionText}>Save All Resources</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryActionButton, { backgroundColor: theme.primaryLight }]}
          onPress={() => setStep('input')}
        >
          <Ionicons name="refresh-outline" size={18} color={theme.primary} />
          <Text style={[styles.secondaryActionText, { color: theme.primary }]}>Try Another Topic</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // Render the detail screen
  const renderDetailScreen = () => (
    <ScrollView style={[styles.detailContainer, { backgroundColor: theme.background }]}>
      {/* Header with back button and topic */}
      <View style={styles.noteHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setStep('results')}
        >
          <Ionicons name="arrow-back" size={24} color={theme.primary} />
          <Text style={[styles.backButtonText, { color: theme.primary }]}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.topicBadge, { backgroundColor: theme.primaryLight, color: theme.primary }]}>{topic}</Text>
      </View>

      {/* Document-like preview card */}
      <View style={[styles.notePreviewCard, { backgroundColor: theme.card }]}>
        {/* Premium document header with AI badge & subject */}
        <View style={[styles.documentHeader, { backgroundColor: theme.primaryLight }]}>
          <View style={styles.documentHeaderContent}>
            <Text style={[styles.documentType, { color: theme.primary }]}>STUDY RESOURCE</Text>
            <Text style={[styles.detailTitle, { color: theme.text }]}>{selectedResource.title}</Text>
            <View style={styles.documentMeta}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={14} color={theme.textSecondary} />
                <Text style={[styles.metaText, { color: theme.textSecondary }]}>{new Date().toDateString()}</Text>
              </View>
              <View style={[styles.aiBadge, { backgroundColor: theme.accent || '#FF8A65' }]}>
                <Ionicons name="sparkles-outline" size={14} color="#FFFFFF" />
                <Text style={styles.aiBadgeText}>AI Generated</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quick summary section */}
        <View style={styles.summarySection}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>SUMMARY</Text>
          <Text style={[styles.detailDescription, { color: theme.text }]}>{selectedResource.description}</Text>
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        {/* Key points with better styling */}
        <View style={styles.contentSection}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>KEY POINTS</Text>
          <View style={styles.keyPointsList}>
            {selectedResource.keyPoints.map((point, index) => (
              <View key={index} style={styles.keyPointItem}>
                <View style={[styles.bulletPoint, { backgroundColor: theme.primary }]}>
                  <Text style={styles.bulletPointText}>{index + 1}</Text>
                </View>
                <Text style={[styles.keyPointText, { color: theme.text }]}>{point}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Document footer */}
        <View style={[styles.documentFooter, {
          backgroundColor: theme.isDark ? theme.background : '#FAFAFA',
          borderTopColor: theme.border
        }]}>
          <View style={styles.footerContent}>
            <Ionicons name="bookmark-outline" size={16} color={theme.primary} />
            <Text style={[styles.footerText, { color: theme.textSecondary }]}>Save this resource for offline access</Text>
          </View>
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: theme.primary }]}
          onPress={() => saveResource(selectedResource)}
        >
          <Ionicons name="save-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Save as Note</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: theme.primary }]}
          onPress={() => convertToFlashcards(selectedResource)}
          disabled={generating}
        >
          {generating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="card-outline" size={18} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Create Flashcards</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalContainer}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
          >
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>

          {step === 'input' && renderInputScreen()}
          {step === 'results' && renderResultsScreen()}
          {step === 'detail' && renderDetailScreen()}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    borderRadius: 12,
    width: '99%',
    height: '95%',
    paddingVertical: 16,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  inputContainer: {
    padding: 16,
  },
  input: {
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  generateButton: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  resultsContainer: {
    flex: 1,
  },
  resultsHeader: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topicBadgeLarge: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  topicBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  topicImageContainer: {
    position: 'relative',
    width: '100%',
    height: 180,
    marginBottom: 24,
  },
  topicImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 12,
  },
  imageOverlayText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  resourcesSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  resourceListContainer: {
    marginBottom: 16,
  },
  resourceCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  resourceCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resourceNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  resourceNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  resourceItemContent: {
    flex: 1,
  },
  resourceItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  resourceItemDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '500',
  },
  resultsActionsContainer: {
    padding: 16,
    flexDirection: 'column',
    gap: 12,
  },
  primaryActionButton: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  secondaryActionButton: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  secondaryActionText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  detailContainer: {
    flex: 1,
    padding: 16,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    marginLeft: 8,
  },
  topicBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 16,
    fontSize: 14,
    fontWeight: '500',
  },
  notePreviewCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  documentHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  documentHeaderContent: {
    alignItems: 'flex-start',
  },
  documentType: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 8,
    letterSpacing: 1,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    marginLeft: 4,
  },
  aiBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  summarySection: {
    padding: 20,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 12,
    letterSpacing: 1,
  },
  detailDescription: {
    fontSize: 16,
    lineHeight: 22,
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
  },
  contentSection: {
    padding: 20,
  },
  keyPointsList: {
    marginTop: 8,
  },
  keyPointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  bulletPoint: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  bulletPointText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  keyPointText: {
    fontSize: 16,
    flex: 1,
    lineHeight: 22,
  },
  noteImageContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 12,
  },
  noteImage: {
    width: '100%',
    height: 180,
    backgroundColor: '#F0F0F0',
  },
  imageCaption: {
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 8,
  },
  documentFooter: {
    padding: 20,
    borderTopWidth: 1,
  },
  footerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    fontSize: 12,
    marginLeft: 6,
  },
  actionButtonsContainer: {
    gap: 10,
    marginBottom: 20,
  },
  primaryButton: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  secondaryButton: {
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  localSaveButton: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  localSaveAllButton: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  localSaveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  }
});

export default AIResourceGenerator;