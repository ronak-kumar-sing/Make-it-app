import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { differenceInCalendarDays, format } from 'date-fns';
import { useContext, useState } from 'react';
import { Alert, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppContext } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { dayKey, examDay, isExamPast } from '../state/dates';
import type { Exam } from '../state/types';

interface ExamForm {
  id?: string;
  title: string;
  description: string;
  subject: string;
  date: Date;
  startTime: string;
  endTime: string;
  location: string;
  completed: boolean;
}

const emptyForm = (): ExamForm => {
  const now = new Date();
  return {
    title: '',
    description: '',
    subject: '',
    date: now,
    startTime: format(now, 'HH:mm'),
    endTime: format(new Date(now.getTime() + 60 * 60 * 1000), 'HH:mm'),
    location: '',
    completed: false,
  };
};

/** The time pickers work with Date objects, the saved exam with "HH:mm". */
const timeToDate = (time: string): Date => {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours || 0, minutes || 0, 0, 0);
  return date;
};

const ExamsScreen = () => {
  const { theme, isDark } = useTheme();
  const { exams, subjects, addExam, updateExam, deleteExam } = useContext(AppContext);

  const [modalVisible, setModalVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [newExam, setNewExam] = useState<ExamForm>(emptyForm);

  // Upcoming first (soonest at the top), then past ones.
  const sortedExams = [...exams].sort(
    (a, b) => Number(isExamPast(a)) - Number(isExamPast(b)) || examDay(a).getTime() - examDay(b).getTime(),
  );

  const onDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) setNewExam({ ...newExam, date: selectedDate });
  };

  const onStartTimeChange = (_event: DateTimePickerEvent, selected?: Date) => {
    setShowStartTimePicker(false);
    if (selected) setNewExam({ ...newExam, startTime: format(selected, 'HH:mm') });
  };

  const onEndTimeChange = (_event: DateTimePickerEvent, selected?: Date) => {
    setShowEndTimePicker(false);
    if (selected) setNewExam({ ...newExam, endTime: format(selected, 'HH:mm') });
  };

  const formatDate = (date: string): string => format(examDay({ date }), 'EEEE, MMMM d, yyyy');

  const getDaysUntil = (date: string): string => {
    const days = differenceInCalendarDays(examDay({ date }), new Date());
    if (days < 0) return 'Past';
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `${days} days`;
  };

  const saveExam = () => {
    if (!newExam.title.trim()) {
      Alert.alert('Please enter a title for the exam.');
      return;
    }
    const { id, date, ...fields } = newExam;
    const exam = { ...fields, date: dayKey(date) };
    if (id) updateExam(id, exam);
    else addExam(exam);
    setModalVisible(false);
  };

  const confirmDeleteExam = (id: string) => {
    Alert.alert('Delete Exam', 'Are you sure you want to delete this exam?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteExam(id) },
    ]);
  };

  const toggleExamCompletion = (id: string) => {
    const exam = exams.find((e) => e.id === id);
    if (exam) updateExam(id, { completed: !exam.completed });
  };

  const openAddExamModal = () => {
    setNewExam(emptyForm());
    setModalVisible(true);
  };

  const editExam = (item: Exam) => {
    const blank = emptyForm();
    setNewExam({
      id: item.id,
      title: item.title,
      description: item.description ?? '',
      subject: item.subject ?? '',
      date: examDay(item),
      startTime: item.startTime || item.time || blank.startTime,
      endTime: item.endTime || blank.endTime,
      location: item.location ?? '',
      completed: item.completed,
    });
    setModalVisible(true);
  };

  // Render an exam item
  const renderExamItem = ({ item }: { item: Exam }) => {
    const subjectColor = subjects.find(s => s.name === item.subject)?.color || '#607D8B';
    const daysUntil = getDaysUntil(item.date);
    const isPastExam = isExamPast(item);

    return (
      <TouchableOpacity
        style={[
          styles.examItem,
          { backgroundColor: theme.card },
          item.completed && { backgroundColor: theme.card }
        ]}
        onPress={() => editExam(item)}
      >
        <View style={styles.examHeader}>
          <View style={styles.examTitleContainer}>
            <Text
              style={[
                styles.examTitle,
                { color: theme.text },
                item.completed && { color: theme.textSecondary, textDecorationLine: 'line-through' }
              ]}
            >
              {item.title}
            </Text>
            {item.subject && (
              <View style={[styles.subjectOption, { backgroundColor: `${subjectColor}20` }]}>
                <Text style={[styles.subjectText, { color: subjectColor }]}>
                  {item.subject}
                </Text>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.statusButton,
              item.completed ?
                { backgroundColor: `${theme.success}20` } :
                isPastExam ?
                  { backgroundColor: `${theme.danger}20` } :
                  { backgroundColor: `${theme.primary}20` }
            ]}
            onPress={() => toggleExamCompletion(item.id)}
          >
            <Text style={[
              styles.statusButtonText,
              {
                color: item.completed ? theme.success :
                  isPastExam ? theme.danger :
                    theme.primary
              }
            ]}>
              {item.completed ? 'Completed' : isPastExam ? 'Past' : daysUntil}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.examDetails}>
          <View style={styles.examDetail}>
            <Ionicons name="calendar-outline" size={16} color={theme.textSecondary} />
            <Text style={[styles.examDetailText, { color: theme.textSecondary }]}>{formatDate(item.date)}</Text>
          </View>
          {(item.startTime || item.time) && (
            <View style={styles.examDetail}>
              <Ionicons name="time-outline" size={16} color={theme.textSecondary} />
              <Text style={[styles.examDetailText, { color: theme.textSecondary }]}>
                {item.startTime ? `${item.startTime} - ${item.endTime || '?'}` : item.time}
              </Text>
            </View>
          )}
          {item.location && (
            <View style={styles.examDetail}>
              <Ionicons name="location-outline" size={16} color={theme.textSecondary} />
              <Text style={[styles.examDetailText, { color: theme.textSecondary }]}>{item.location}</Text>
            </View>
          )}
        </View>
        <View style={styles.examActions}>
          <TouchableOpacity
            style={styles.examAction}
            onPress={() => editExam(item)}
          >
            <Ionicons name="create-outline" size={20} color={theme.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.examAction}
            onPress={() => confirmDeleteExam(item.id)}
          >
            <Ionicons name="trash-outline" size={20} color={theme.danger} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  // Render the screen content
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ flex: 1, padding: 16 }}>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={openAddExamModal}
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Add Exam</Text>
        </TouchableOpacity>

        {/* Exams List */}
        {exams.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No exams yet. Tap the button above to add one.
            </Text>
          </View>
        ) : (
          <FlatList
            data={sortedExams}
            renderItem={renderExamItem}
            keyExtractor={(item: Exam) => item.id}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </View>

      {/* Add/Edit Exam Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.modalContent,
            {
              backgroundColor: theme.card,
              height: '90%'  // Set a fixed height for the modal
            }
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {newExam.id ? 'Edit Exam' : 'Add Exam'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              {/* Title Input */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Title *</Text>
              <TextInput
                style={[styles.input, {
                  backgroundColor: theme.background,
                  color: theme.text,
                  borderColor: theme.border,
                  borderWidth: 1
                }]}
                value={newExam.title}
                onChangeText={(text) => setNewExam({ ...newExam, title: text })}
                placeholder="Exam Title"
                placeholderTextColor={theme.textSecondary}
              />

              {/* Subject Dropdown */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Subject</Text>
              <View style={[styles.input, {
                backgroundColor: theme.background,
                borderColor: theme.border,
                borderWidth: 1
              }]}>
                <Ionicons name="book-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={{ flex: 1, color: theme.text }}
                  value={newExam.subject}
                  onChangeText={(text) => setNewExam({ ...newExam, subject: text })}
                  placeholder="Select or enter subject"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>

              {/* Subject Quick Selection */}
              <View style={styles.subjectContainer}>
                {subjects.map(subject => (
                  <TouchableOpacity
                    key={subject.id}
                    style={[
                      styles.subjectTag,
                      { backgroundColor: isDark ? `${subject.color}15` : `${subject.color}20` },
                      newExam.subject === subject.name && {
                        backgroundColor: isDark ? `${subject.color}30` : `${subject.color}40`,
                        borderWidth: 1,
                        borderColor: `${subject.color}50`
                      }
                    ]}
                    onPress={() => setNewExam({ ...newExam, subject: subject.name })}
                  >
                    <Text
                      style={[
                        styles.subjectText,
                        { color: subject.color },
                        newExam.subject === subject.name && { fontWeight: 'bold' }
                      ]}
                    >
                      {subject.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Date Picker */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Date *</Text>
              <TouchableOpacity
                style={[styles.input, {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  borderWidth: 1
                }]}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                <Text style={{ color: theme.text }}>{format(newExam.date, 'EEEE, MMMM d, yyyy')}</Text>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={newExam.date}
                  mode="date"
                  display="default"
                  onChange={onDateChange}
                />
              )}

              {/* Start Time Picker */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Start Time</Text>
              <TouchableOpacity
                style={[styles.input, {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  borderWidth: 1
                }]}
                onPress={() => setShowStartTimePicker(true)}
              >
                <Ionicons name="time-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                <Text style={{ color: theme.text }}>{newExam.startTime}</Text>
              </TouchableOpacity>

              {showStartTimePicker && (
                <DateTimePicker
                  value={timeToDate(newExam.startTime)}
                  mode="time"
                  display="default"
                  onChange={onStartTimeChange}
                />
              )}

              {/* End Time Picker */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>End Time</Text>
              <TouchableOpacity
                style={[styles.input, {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  borderWidth: 1
                }]}
                onPress={() => setShowEndTimePicker(true)}
              >
                <Ionicons name="time-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                <Text style={{ color: theme.text }}>{newExam.endTime}</Text>
              </TouchableOpacity>

              {showEndTimePicker && (
                <DateTimePicker
                  value={timeToDate(newExam.endTime)}
                  mode="time"
                  display="default"
                  onChange={onEndTimeChange}
                />
              )}

              {/* Location Input */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Location (optional)</Text>
              <View style={[styles.input, {
                backgroundColor: theme.background,
                borderColor: theme.border,
                borderWidth: 1
              }]}>
                <Ionicons name="location-outline" size={20} color={theme.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={{ flex: 1, color: theme.text }}
                  value={newExam.location}
                  onChangeText={(text) => setNewExam({ ...newExam, location: text })}
                  placeholder="e.g. Room 101"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>

              {/* Description Input */}
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Description (optional)</Text>
              <TextInput
                style={[styles.textArea, {
                  backgroundColor: theme.background,
                  color: theme.text,
                  borderColor: theme.border,
                  borderWidth: 1
                }]}
                value={newExam.description}
                onChangeText={(text) => setNewExam({ ...newExam, description: text })}
                placeholder="Add notes about the exam"
                placeholderTextColor={theme.textSecondary}
                multiline={true}
                numberOfLines={4}
                textAlignVertical="top"
              />

              {/* Completed Checkbox */}
              {newExam.id && (
                <TouchableOpacity
                  style={styles.completedCheckbox}
                  onPress={() => setNewExam({ ...newExam, completed: !newExam.completed })}
                >
                  <View style={[
                    styles.checkbox,
                    { borderColor: theme.primary },
                    newExam.completed && { backgroundColor: theme.primary }
                  ]}>
                    {newExam.completed && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                  </View>
                  <Text style={[styles.checkboxLabel, { color: theme.text }]}>Mark as completed</Text>
                </TouchableOpacity>
              )}

              {/* Save Button */}
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: theme.primary }]}
                onPress={saveExam}
              >
                <Text style={[styles.saveButtonText, { color: '#FFFFFF' }]}>
                  {newExam.id ? 'Update Exam' : 'Add Exam'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginBottom: 16,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 8,
    paddingHorizontal: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
  },
  listContainer: {
    paddingBottom: 16,
  },
  examItem: {
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  examHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  examTitleContainer: {
    flex: 1,
    marginRight: 12,
  },
  examTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  subjectTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  subjectText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  examDetails: {
    marginBottom: 12,
  },
  examDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  examDetailText: {
    fontSize: 14,
    marginLeft: 6,
  },
  examActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  examAction: {
    padding: 8,
    marginLeft: 12,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end', // Changed to show modal from bottom
    alignItems: 'center',
    padding: 0, // Removed padding
    margin: 0,
  },
  modalContent: {
    width: '100%', // Full width
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalScroll: {
    padding: 16,
    flexGrow: 0,
  },
  inputLabel: {
    marginBottom: 6,
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 8,
  },
  textArea: {
    height: 100,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    marginBottom: 16,
  },
  completedCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderRadius: 4,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxLabel: {
    fontSize: 16,
  },
  saveButton: {
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  subjectContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    marginTop: -8,
  },
  subjectOption: {
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    margin: 4,
  },
});

export default ExamsScreen;
