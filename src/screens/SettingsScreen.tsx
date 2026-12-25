import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { format } from 'date-fns';
import { useContext, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ApiKeySection from '../components/ApiKeySection';
import { AppContext } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { deleteApiKey } from '../services/apiKey';
import type { Settings } from '../state/types';

const SettingsScreen = () => {
  const { settings, updateSettings, exportData, importData, archiveOldTasks, lastBackup, resetData } =
    useContext(AppContext);
  const { theme, isDark, toggleTheme, themeMode, setThemeMode } = useTheme();

  // Edits are held here until "Save Settings" is pressed.
  const [draft, setDraft] = useState<Settings>(settings);
  // A restored or reset data set replaces the draft too.
  const [savedSettings, setSavedSettings] = useState(settings);
  if (settings !== savedSettings) {
    setSavedSettings(settings);
    setDraft(settings);
  }

  const {
    pomodoroLength,
    shortBreakLength,
    longBreakLength,
    longBreakInterval,
    dailyGoalMinutes,
    weeklyTaskGoal,
    notifications,
    autoArchive,
    archiveDays,
    taskRetentionWeeks,
    taskReminderMinutes,
    enabledFilters,
    prioritizeOverdue,
  } = draft;

  const setter =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      setDraft((current) => ({ ...current, [key]: value }));

  const handlePomodoroChange = setter('pomodoroLength');
  const handleShortBreakChange = setter('shortBreakLength');
  const handleLongBreakChange = setter('longBreakLength');
  const handleLongBreakIntervalChange = setter('longBreakInterval');
  const handleDailyGoalChange = setter('dailyGoalMinutes');
  const handleWeeklyTaskGoalChange = setter('weeklyTaskGoal');
  const handleNotificationsChange = setter('notifications');
  const handleAutoArchiveChange = setter('autoArchive');
  const handleArchiveDaysChange = setter('archiveDays');
  const handleTaskRetentionChange = setter('taskRetentionWeeks');
  const handleTaskReminderMinutesChange = setter('taskReminderMinutes');
  const handleFiltersChange = setter('enabledFilters');
  const handlePrioritizeOverdueChange = setter('prioritizeOverdue');

  // Format date for display
  const formatDate = (dateString: string): string => format(new Date(dateString), 'MMM d, yyyy, h:mm a');

  const handleExport = async () => {
    await exportData();
  };

  const handleImport = () => {
    Alert.alert('Import Data', 'Importing a backup replaces your current data. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Import',
        onPress: async () => {
          if (await importData()) Alert.alert('Success', 'Your backup has been restored.');
        },
      },
    ]);
  };

  const handleArchiveOldTasks = () => {
    Alert.alert('Archive Old Tasks', `Archive completed tasks older than ${archiveDays} days, and past-due ones?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        onPress: () => Alert.alert('Tasks Archived', `${archiveOldTasks(archiveDays)} tasks have been archived.`),
      },
    ]);
  };

  const resetAppData = () => {
    Alert.alert('Reset All Data', 'Delete all app data and the saved API key? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          await deleteApiKey();
          resetData();
        },
      },
    ]);
  };

  const saveSettings = () => {
    updateSettings(draft);
    Alert.alert('Settings Saved', 'Your settings have been saved.');
  };

  // Get theme mode text
  const getThemeModeText = () => {
    switch (themeMode) {
      case 'light': return 'Light';
      case 'dark': return 'Dark';
      case 'system': return 'System';
      default: return 'System';
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
        </View>

        {/* Theme Settings Section */}
        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Appearance</Text>

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Theme Mode</Text>
            <TouchableOpacity
              style={[styles.themeButton, { backgroundColor: theme.primaryLight }]}
              onPress={() => {
                toggleTheme();
              }}
            >
              <Ionicons
                name={isDark ? "moon" : "sunny"}
                size={18}
                color={theme.primary}
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.themeButtonText, { color: theme.primary }]}>
                {getThemeModeText()}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.themeOptions}>
            <TouchableOpacity
              style={[
                styles.themeOption,
                themeMode === 'light' && { backgroundColor: theme.primaryLight, borderColor: theme.primary }
              ]}
              onPress={() => {
                setThemeMode('light');
              }}
            >
              <Ionicons name="sunny" size={24} color={themeMode === 'light' ? theme.primary : theme.textSecondary} />
              <Text style={[
                styles.themeOptionText,
                { color: themeMode === 'light' ? theme.primary : theme.textSecondary }
              ]}>
                Light
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOption,
                themeMode === 'dark' && { backgroundColor: theme.primaryLight, borderColor: theme.primary }
              ]}
              onPress={() => {
                setThemeMode('dark');
              }}
            >
              <Ionicons name="moon" size={24} color={themeMode === 'dark' ? theme.primary : theme.textSecondary} />
              <Text style={[
                styles.themeOptionText,
                { color: themeMode === 'dark' ? theme.primary : theme.textSecondary }
              ]}>
                Dark
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOption,
                themeMode === 'system' && { backgroundColor: theme.primaryLight, borderColor: theme.primary }
              ]}
              onPress={() => {
                setThemeMode('system');
              }}
            >
              <Ionicons name="phone-portrait" size={24} color={themeMode === 'system' ? theme.primary : theme.textSecondary} />
              <Text style={[
                styles.themeOptionText,
                { color: themeMode === 'system' ? theme.primary : theme.textSecondary }
              ]}>
                System
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Timer Settings</Text>

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Focus Duration</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{pomodoroLength} min</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={5}
            maximumValue={60}
            step={5}
            value={pomodoroLength}
            onValueChange={handlePomodoroChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Short Break Duration</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{shortBreakLength} min</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={15}
            step={1}
            value={shortBreakLength}
            onValueChange={handleShortBreakChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Long Break Duration</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{longBreakLength} min</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={5}
            maximumValue={30}
            step={5}
            value={longBreakLength}
            onValueChange={handleLongBreakChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Long Break After</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{longBreakInterval} sessions</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={2}
            maximumValue={6}
            step={1}
            value={longBreakInterval}
            onValueChange={handleLongBreakIntervalChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Goal Settings</Text>

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Daily Study Goal</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{(dailyGoalMinutes / 60).toFixed(1)} hrs</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={30}
            maximumValue={480}
            step={30}
            value={dailyGoalMinutes}
            onValueChange={handleDailyGoalChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Weekly Tasks Goal</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{weeklyTaskGoal} tasks</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={5}
            maximumValue={50}
            step={5}
            value={weeklyTaskGoal}
            onValueChange={handleWeeklyTaskGoalChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Task Filters</Text>

          <Text style={[styles.settingDescription, { color: theme.textSecondary }]}>
            Customize the filters shown on your Tasks screen
          </Text>

          <View style={styles.taskFilterGrid}>
            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.today ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, today: !enabledFilters.today })}
            >
              <Ionicons
                name="today"
                size={20}
                color={enabledFilters.today ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.today ? "#FFFFFF" : theme.textSecondary }
              ]}>
                Today
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.upcoming ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, upcoming: !enabledFilters.upcoming })}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={enabledFilters.upcoming ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.upcoming ? "#FFFFFF" : theme.textSecondary }
              ]}>
                Upcoming
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.taskFilterGrid}>
            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.overdue ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, overdue: !enabledFilters.overdue })}
            >
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={enabledFilters.overdue ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.overdue ? "#FFFFFF" : theme.textSecondary }
              ]}>
                Overdue
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.ongoing ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, ongoing: !enabledFilters.ongoing })}
            >
              <Ionicons
                name="hourglass"
                size={20}
                color={enabledFilters.ongoing ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.ongoing ? "#FFFFFF" : theme.textSecondary }
              ]}>
                In Progress
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.taskFilterGrid}>
            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.thisWeek ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, thisWeek: !enabledFilters.thisWeek })}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={enabledFilters.thisWeek ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.thisWeek ? "#FFFFFF" : theme.textSecondary }
              ]}>
                This Week
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.priority ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, priority: !enabledFilters.priority })}
            >
              <Ionicons
                name="flag"
                size={20}
                color={enabledFilters.priority ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.priority ? "#FFFFFF" : theme.textSecondary }
              ]}>
                High Priority
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.taskFilterGrid}>
            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.completed ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, completed: !enabledFilters.completed })}
            >
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={enabledFilters.completed ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.completed ? "#FFFFFF" : theme.textSecondary }
              ]}>
                Completed
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.taskFilter,
                { backgroundColor: enabledFilters.archived ? theme.primary : theme.border + '30' },
              ]}
              onPress={() => handleFiltersChange({ ...enabledFilters, archived: !enabledFilters.archived })}
            >
              <Ionicons
                name="archive"
                size={20}
                color={enabledFilters.archived ? "#FFFFFF" : theme.textSecondary}
              />
              <Text style={[
                styles.taskFilterText,
                { color: enabledFilters.archived ? "#FFFFFF" : theme.textSecondary }
              ]}>
                Archived
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Prioritize Overdue Tasks</Text>
            <Switch
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={theme.border}
              onValueChange={handlePrioritizeOverdueChange}
              value={prioritizeOverdue}
            />
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>App Settings</Text>

          <View style={styles.toggleItem}>
            <Text style={[styles.toggleLabel, { color: theme.text }]}>Notifications</Text>
            <Switch
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={theme.border}
              onValueChange={handleNotificationsChange}
              value={notifications}
            />
          </View>

          {notifications && (
            <>
              <View style={[styles.settingItem, { marginTop: 16 }]}>
                <Text style={[styles.settingLabel, { color: theme.text }]}>
                  Task Reminder Time
                </Text>
                <View style={styles.sliderContainer}>
                  <Slider
                    style={{ width: '60%', height: 40 }} // Slider remains 60% width
                    minimumValue={1}
                    maximumValue={30} // Assuming max 30 minutes based on your current code, adjust if needed
                    step={1}
                    value={taskReminderMinutes}
                    onValueChange={handleTaskReminderMinutesChange}
                    minimumTrackTintColor={theme.primary}
                    maximumTrackTintColor={theme.border}
                    thumbTintColor={theme.primary}
                  />
                  {/* This View will now appear below the Slider */}
                  <View style={styles.reminderTimeDisplay}>
                    <View style={styles.reminderTimeIcon}>
                      <Ionicons name="alarm-outline" size={16} color={theme.text} />
                      <Text style={[styles.reminderTimeText, { color: theme.text }]}>
                        {taskReminderMinutes} min
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </>
          )}

        </View>

        <ApiKeySection />

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data Management</Text>

          <View style={styles.toggleItem}>
            <Text style={[styles.toggleLabel, { color: theme.text }]}>Auto-Archive Old Tasks</Text>
            <Switch
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={theme.border}
              onValueChange={handleAutoArchiveChange}
              value={autoArchive}
            />
          </View>

          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            When on, completed tasks are archived a day later if they are past due or old enough.
          </Text>

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Archive After (Days)</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{archiveDays} days</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={7}
            maximumValue={90}
            step={7}
            value={archiveDays}
            onValueChange={handleArchiveDaysChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
            disabled={!autoArchive}
          />

          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Task Retention Period</Text>
            <Text style={[styles.settingValue, { color: theme.primary }]}>{taskRetentionWeeks} weeks</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={1}
            maximumValue={52}
            step={1}
            value={taskRetentionWeeks}
            onValueChange={handleTaskRetentionChange}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={theme.border}
            thumbTintColor={theme.primary}
          />

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.primaryLight }]}
            onPress={handleArchiveOldTasks}
          >
            <Ionicons name="archive-outline" size={20} color={theme.primary} />
            <Text style={[styles.actionButtonText, { color: theme.primary }]}>Archive Old Tasks Now</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.primaryLight }]}
            onPress={handleExport}
          >
            <Ionicons name="download-outline" size={20} color={theme.primary} />
            <Text style={[styles.actionButtonText, { color: theme.primary }]}>Export Data Backup</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.primaryLight }]}
            onPress={handleImport}
          >
            <Ionicons name="cloud-download-outline" size={20} color={theme.primary} />
            <Text style={[styles.actionButtonText, { color: theme.primary }]}>Import Data Backup</Text>
          </TouchableOpacity>

          {lastBackup && (
            <Text style={[styles.lastBackupText, { color: theme.textSecondary }]}>
              Last backup: {formatDate(lastBackup)}
            </Text>
          )}

          <TouchableOpacity
            style={[styles.resetButton, { borderColor: theme.danger }]}
            onPress={resetAppData}
          >
            <Text style={[styles.resetButtonText, { color: theme.danger }]}>Reset All Data</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.section, { backgroundColor: theme.card }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Developer Details</Text>

          <View style={styles.aboutContainer}>
            <Text style={[styles.appName, { color: theme.primary }]}>Make-it</Text>
            <Text style={[styles.versionText, { color: theme.textSecondary }]}>Version 1.0.0</Text>

            <Text style={[styles.developerName, { color: theme.text }]}>Ronak Kumar Singh</Text>
            <Text style={[styles.developerInfo, { color: theme.textSecondary }]}>Lovely Professional University</Text>

            <TouchableOpacity
              style={[styles.aboutItem, { borderBottomColor: theme.border }]}
              onPress={() => Linking.openURL('https://www.linkedin.com/in/ronak-kumar-a2b721285/')}
            >
              <Ionicons name="logo-linkedin" size={24} color={theme.primary} />
              <Text style={[styles.aboutItemText, { color: theme.text }]}>LinkedIn</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.aboutItem, { borderBottomColor: theme.border }]}
              onPress={() => Linking.openURL('https://www.instagram.com/_ronak.kumar/')}
            >
              <Ionicons name="logo-instagram" size={24} color={theme.primary} />
              <Text style={[styles.aboutItemText, { color: theme.text }]}>Instagram</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.aboutItem, { borderBottomColor: theme.border }]}
              onPress={() => Linking.openURL('https://github.com/ronak-kumar-sing/')}
            >
              <Ionicons name="logo-github" size={24} color={theme.primary} />
              <Text style={[styles.aboutItemText, { color: theme.text }]}>GitHub</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.aboutItem, { borderBottomColor: theme.border }]}
              onPress={() => Linking.openURL('https://make-it-showcase.vercel.app/')}
            >
              <Ionicons name="globe-outline" size={24} color={theme.primary} />
              <Text style={[styles.aboutItemText, { color: theme.text }]}>Website</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Manual save button */}
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: theme.primary }]}
          onPress={saveSettings}
        >
          <Text style={styles.saveButtonText}>Save Settings</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  section: {
    padding: 16,
    marginBottom: 8,
    borderRadius: 8,
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 16,
  },
  settingValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderContainer: {
    flexDirection: 'column', // Changed from 'row'
    alignItems: 'flex-start', // Align items to the start of the column
    width: '100%', // Container takes full available width in settingItem
  },
  sliderValue: {
    // marginLeft: 8, // Removed as it's no longer side-by-side
    fontSize: 14,
    fontWeight: 'bold',
    minWidth: 50,
    textAlign: 'right',
  },
  toggleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  toggleLabel: {
    fontSize: 16,
  },
  themeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  themeButtonText: {
    fontWeight: '500',
  },
  themeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  themeOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  themeOptionText: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  actionButtonText: {
    fontSize: 16,
    marginLeft: 12,
  },
  settingDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  taskFilterGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  taskFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
  },
  taskFilterText: {
    marginLeft: 8,
    fontSize: 14,
  },
  lastBackupText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  infoText: {
    fontSize: 12,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  aboutContainer: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  versionText: {
    fontSize: 14,
    marginBottom: 16,
  },
  aboutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    width: '100%',
  },
  aboutItemText: {
    fontSize: 16,
    marginLeft: 12,
  },
  saveButton: {
    borderRadius: 8,
    padding: 16,
    margin: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resetButton: {
    backgroundColor: 'transparent',
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  resetButtonText: {
    fontWeight: '600',
    fontSize: 16,
  },
  developerName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 4,
  },
  developerInfo: {
    fontSize: 16,
    marginBottom: 16,
  },
  reminderTimeDisplay: {
    marginTop: 4, // Keeps some space from the slider
    width: '100%', // Text container takes full width of sliderContainer
    alignItems: 'flex-start', // Align content to the left
  },
  reminderTimeIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reminderTimeText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default SettingsScreen;