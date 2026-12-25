import { Ionicons } from '@expo/vector-icons';
import { useContext, useState } from 'react';
import { FlatList, Modal, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProgressRing from '../components/ProgressRing';
import TaskSelectionItem from '../components/TaskSelectionItem';
import { AppContext } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { dayKey } from '../state/dates';
import { modeMinutes, type TimerMode } from '../timer/timer';
import { useTimer } from '../timer/useTimer';

const MODES: { mode: TimerMode; label: string; caption: string }[] = [
  { mode: 'pomodoro', label: 'Focus', caption: 'Focus Time' },
  { mode: 'shortBreak', label: 'Short Break', caption: 'Short Break' },
  { mode: 'longBreak', label: 'Long Break', caption: 'Long Break' },
];

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const TimerScreen = () => {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const { settings, tasks, stats, recordStudySession } = useContext(AppContext);
  const { state, ready, running, secondsLeft, toggle, reset, selectTask } = useTimer({
    settings,
    onFocusFinished: recordStudySession,
  });
  const [showTaskSelection, setShowTaskSelection] = useState(false);

  const openTasks = tasks.filter((task) => !task.completed && !task.archived);
  const selectedTask = openTasks.find((task) => task.id === state.taskId);
  const todayKey = dayKey(new Date());
  const sessionsToday = stats.recentSessions.filter((session) => dayKey(new Date(session.timestamp)) === todayKey).length;

  const colors: Record<TimerMode, string> = {
    pomodoro: theme.primary,
    shortBreak: theme.success,
    longBreak: theme.warning,
  };
  const color = colors[state.mode];
  // White text is unreadable on the yellow long-break colour.
  const onColor = state.mode === 'longBreak' ? '#1F1F1F' : '#FFFFFF';
  const totalSeconds = (state.durationMinutes ?? modeMinutes(state.mode, settings)) * 60;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar backgroundColor={theme.background} barStyle={theme.statusBar} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.headerTitle, { color: theme.text }]} accessibilityRole="header">
          Study Timer
        </Text>

        <View style={styles.modeSelection}>
          {MODES.map(({ mode, label }) => {
            const active = state.mode === mode;
            return (
              <TouchableOpacity
                key={mode}
                style={[styles.modeButton, active && { backgroundColor: colors[mode] }]}
                disabled={running}
                onPress={() => !active && reset(mode)}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: running }}
              >
                <Text style={[styles.modeButtonText, { color: active ? onColor : theme.text }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ProgressRing
          progress={totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0}
          size={Math.min(280, width - 96)}
          strokeWidth={18}
          textColor={theme.text}
          progressColor={color}
          backgroundColor={`${color}20`}
          showPercentage={false}
        >
          <Text style={[styles.timerText, { color: theme.text }]} accessibilityRole="timer">
            {formatTime(secondsLeft)}
          </Text>
          <Text style={[styles.timerLabel, { color: theme.textSecondary }]}>
            {MODES.find((item) => item.mode === state.mode)?.caption}
          </Text>
        </ProgressRing>

        <View style={styles.taskSection}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>CURRENT TASK</Text>
          <TouchableOpacity
            style={[styles.taskCard, { backgroundColor: theme.card }]}
            onPress={() => setShowTaskSelection(true)}
            accessibilityRole="button"
          >
            {selectedTask ? (
              <>
                <Text style={[styles.taskTitle, { color: theme.text }]}>{selectedTask.title}</Text>
                <Text style={{ color: theme.primary }}>
                  {selectedTask.subject ? `${selectedTask.subject} · ` : ''}Change task
                </Text>
              </>
            ) : (
              <Text style={[styles.taskTitle, { color: theme.primary }]}>Select a task</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.resetButton, { backgroundColor: theme.card }]}
            onPress={() => reset()}
            disabled={!ready}
            accessibilityRole="button"
            accessibilityLabel="Reset timer"
          >
            <Ionicons name="refresh" size={26} color={theme.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleButton, { backgroundColor: running ? theme.danger : color }]}
            onPress={toggle}
            disabled={!ready}
            accessibilityRole="button"
            accessibilityLabel={running ? 'Pause timer' : 'Start timer'}
          >
            <Ionicons name={running ? 'pause' : 'play'} size={32} color={running ? '#FFFFFF' : onColor} />
          </TouchableOpacity>

          <View style={styles.cycle}>
            <Text style={[styles.cycleCount, { color: theme.text }]}>
              {state.completedInCycle}/{settings.longBreakInterval}
            </Text>
            <Text style={[styles.cycleLabel, { color: theme.textSecondary }]}>Sessions</Text>
          </View>
        </View>

        {sessionsToday > 0 && (
          <View style={[styles.todayCard, { backgroundColor: theme.card }]}>
            <Text style={{ color: theme.text }}>
              Today: {sessionsToday} session{sessionsToday === 1 ? '' : 's'}, {stats.todayStudyTime} minutes studied
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={showTaskSelection} transparent animationType="slide" onRequestClose={() => setShowTaskSelection(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Select a Task</Text>
              <TouchableOpacity
                onPress={() => setShowTaskSelection(false)}
                accessibilityRole="button"
                accessibilityLabel="Close task list"
              >
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={openTasks}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TaskSelectionItem
                  task={item}
                  isSelected={state.taskId === item.id}
                  onSelect={() => {
                    selectTask(item.id);
                    setShowTaskSelection(false);
                  }}
                  theme={theme}
                />
              )}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No active tasks available. Create a task to track your study progress.
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { alignItems: 'center', padding: 20, gap: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', alignSelf: 'flex-start' },
  modeSelection: { flexDirection: 'row', gap: 8 },
  modeButton: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20 },
  modeButtonText: { fontSize: 15, fontWeight: 'bold' },
  timerText: { fontSize: 56, fontWeight: 'bold', fontVariant: ['tabular-nums'] },
  timerLabel: { fontSize: 16 },
  taskSection: { alignSelf: 'stretch', gap: 8 },
  sectionTitle: { fontSize: 13, fontWeight: '600' },
  taskCard: { borderRadius: 12, padding: 16, alignItems: 'center', gap: 4 },
  taskTitle: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  controls: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  resetButton: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  toggleButton: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  cycle: { width: 56, alignItems: 'center' },
  cycleCount: { fontSize: 18, fontWeight: 'bold' },
  cycleLabel: { fontSize: 12 },
  todayCard: { alignSelf: 'stretch', borderRadius: 12, padding: 16 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { maxHeight: '70%', padding: 20, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', padding: 24 },
});

export default TimerScreen;
