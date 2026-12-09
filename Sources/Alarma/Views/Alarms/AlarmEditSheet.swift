import SwiftUI

public struct AlarmEditSheet: View {
    @Environment(\.dismiss) private var dismiss

    public var alarmToEdit: Alarm?
    public var onSave: (Alarm) -> Void
    public var onDelete: (() -> Void)?

    @State private var selectedDate: Date = Date()
    @State private var label: String = "Alarma"
    @State private var repeatDays: Set<Weekday> = [.monday, .tuesday, .wednesday, .thursday, .friday]
    @State private var sound: AlarmSound = .radar
    @State private var volume: Double = 0.85
    @State private var snoozeEnabled: Bool = true
    @State private var snoozeDurationMinutes: Int = 9
    @State private var missionType: MissionType = .math
    @State private var difficulty: MissionDifficulty = .medium
    @State private var problemCount: Int = 3
    @State private var category: AlarmCategory = .wakeUp
    @State private var isPlayingPreview: Bool = false
    @State private var isRepeatExpanded: Bool = false

    public init(
        alarmToEdit: Alarm? = nil,
        onSave: @escaping (Alarm) -> Void,
        onDelete: (() -> Void)? = nil
    ) {
        self.alarmToEdit = alarmToEdit
        self.onSave = onSave
        self.onDelete = onDelete
    }

    public var body: some View {
        NavigationStack {
            Form {
                // Section 1: Apple Clock Wheel Time Picker
                Section {
                    DatePicker("", selection: $selectedDate, displayedComponents: .hourAndMinute)
                        #if os(iOS)
                        .datePickerStyle(.wheel)
                        #else
                        .datePickerStyle(.automatic)
                        #endif
                        .labelsHidden()
                        .frame(maxWidth: .infinity)
                }
                .listRowBackground(Color.clear)

                // Section 2: Repetition (Apple Clock style)
                Section("Repetición") {
                    DisclosureGroup(isExpanded: $isRepeatExpanded) {
                        ForEach(Weekday.allCases) { day in
                            Button {
                                if repeatDays.contains(day) {
                                    repeatDays.remove(day)
                                } else {
                                    repeatDays.insert(day)
                                }
                                HapticManager.triggerImpact(.light)
                            } label: {
                                HStack {
                                    Text("Cada \(day.mediumName.lowercased())")
                                        .foregroundStyle(.primary)
                                    Spacer()
                                    if repeatDays.contains(day) {
                                        Image(systemName: "checkmark")
                                            .font(.system(size: 14, weight: .semibold))
                                            .foregroundStyle(Color.orange)
                                    }
                                }
                                .frame(minHeight: 36)
                                .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                        }
                    } label: {
                        HStack {
                            Text("Repetir")
                                .foregroundStyle(.primary)
                            Spacer()
                            Text(repeatSummaryText)
                                .foregroundStyle(.secondary)
                        }
                    }

                    // Quick convenience presets
                    HStack(spacing: 8) {
                        presetChip("Nunca") {
                            repeatDays = []
                        }
                        presetChip("L-V") {
                            repeatDays = [.monday, .tuesday, .wednesday, .thursday, .friday]
                        }
                        presetChip("Fin de sem.") {
                            repeatDays = [.saturday, .sunday]
                        }
                        presetChip("Todos") {
                            repeatDays = Set(Weekday.allCases)
                        }
                    }
                    .padding(.vertical, 2)
                }

                // Section 3: Label & Category
                Section {
                    HStack {
                        Text("Etiqueta")
                            .foregroundStyle(.primary)
                        Spacer()
                        TextField("Alarma", text: $label)
                            .multilineTextAlignment(.trailing)
                            .foregroundStyle(.secondary)
                    }

                    Picker("Categoría", selection: $category) {
                        ForEach(AlarmCategory.allCases) { cat in
                            Label(cat.rawValue, systemImage: cat.iconName).tag(cat)
                        }
                    }
                }

                // Section 4: Sound & Volume
                Section("Sonido") {
                    Picker("Tono de Alarma", selection: $sound) {
                        ForEach(AlarmSound.allCases) { snd in
                            Text(snd.rawValue).tag(snd)
                        }
                    }

                    HStack {
                        Button {
                            if isPlayingPreview {
                                SoundEngine.shared.stop()
                                isPlayingPreview = false
                            } else {
                                SoundEngine.shared.preview(sound: sound, volume: volume)
                                isPlayingPreview = true
                            }
                        } label: {
                            Label(isPlayingPreview ? "Detener muestra" : "Escuchar tono", systemImage: isPlayingPreview ? "stop.fill" : "play.fill")
                                .font(.system(size: 14, weight: .medium))
                                .foregroundStyle(Color.orange)
                        }

                        Spacer()
                    }

                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("Volumen")
                                .font(.system(size: 13))
                                .foregroundStyle(.secondary)
                            Spacer()
                            Text("\(Int(volume * 100))%")
                                .font(.system(size: 13))
                                .foregroundStyle(.secondary)
                        }

                        Slider(value: $volume, in: 0.1...1.0)
                            .tint(.orange)
                    }
                }

                // Section 5: Snooze (Apple 9-minute standard)
                Section {
                    Toggle("Posponer", isOn: $snoozeEnabled)
                        .tint(.green)
                } footer: {
                    Text("Al sonar la alarma, la opción Posponer concederá 9 minutos adicionales de descanso.")
                }

                // Section 6: Wake Missions
                Section {
                    Picker("Misión para apagar", selection: $missionType) {
                        ForEach(MissionType.allCases) { mission in
                            Label(mission.rawValue, systemImage: mission.iconName).tag(mission)
                        }
                    }

                    if missionType != .none {
                        Picker("Dificultad", selection: $difficulty) {
                            ForEach(MissionDifficulty.allCases) { diff in
                                Text(diff.rawValue).tag(diff)
                            }
                        }
                        .pickerStyle(.segmented)

                        if missionType == .math {
                            Stepper("Operaciones: \(problemCount)", value: $problemCount, in: 1...10)
                        }
                    }
                } header: {
                    Text("Reto Anti-Sueño")
                } footer: {
                    Text("Bloquea el apagado de la alarma hasta resolver el reto asignado.")
                }

                // Section 7: Destructive Delete Button (Apple Clock standard)
                if alarmToEdit != nil {
                    Section {
                        Button(role: .destructive) {
                            HapticManager.triggerNotification(.warning)
                            onDelete?()
                            dismiss()
                        } label: {
                            HStack {
                                Spacer()
                                Text("Eliminar alarma")
                                    .font(.system(size: 17, weight: .regular))
                                    .foregroundStyle(.red)
                                Spacer()
                            }
                        }
                    }
                }
            }
            .navigationTitle(alarmToEdit == nil ? "Añadir alarma" : "Editar alarma")
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            #endif
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") {
                        SoundEngine.shared.stop()
                        dismiss()
                    }
                    .foregroundStyle(Color.orange)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar") {
                        save()
                    }
                    .fontWeight(.semibold)
                    .foregroundStyle(Color.orange)
                }
            }
            .onAppear {
                setupInitialValues()
            }
            .onDisappear {
                SoundEngine.shared.stop()
            }
        }
    }

    private var repeatSummaryText: String {
        if repeatDays.isEmpty { return "Nunca" }
        if repeatDays.count == 7 { return "Todos los días" }
        if repeatDays == [.monday, .tuesday, .wednesday, .thursday, .friday] { return "Días laborables" }
        if repeatDays == [.saturday, .sunday] { return "Fines de semana" }
        return repeatDays.sorted().map { $0.mediumName }.joined(separator: ", ")
    }

    private func presetChip(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: 11, weight: .semibold))
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(Color.orange.opacity(0.12))
                .foregroundStyle(Color.orange)
                .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }

    private func setupInitialValues() {
        if let alarm = alarmToEdit {
            label = alarm.label
            repeatDays = alarm.repeatDays
            sound = alarm.sound
            volume = alarm.volume
            snoozeEnabled = alarm.snoozeEnabled
            snoozeDurationMinutes = alarm.snoozeDurationMinutes
            missionType = alarm.missionType
            difficulty = alarm.difficulty
            problemCount = alarm.problemCount
            category = alarm.category

            let parts = alarm.timeString.split(separator: ":").compactMap { Int($0) }
            if parts.count == 2 {
                var components = Calendar.current.dateComponents([.year, .month, .day], from: Date())
                components.hour = parts[0]
                components.minute = parts[1]
                if let date = Calendar.current.date(from: components) {
                    selectedDate = date
                }
            }
        }
    }

    private func save() {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        let timeString = formatter.string(from: selectedDate)

        let alarm = Alarm(
            id: alarmToEdit?.id ?? UUID(),
            timeString: timeString,
            label: label.isEmpty ? "Alarma" : label,
            isEnabled: true,
            repeatDays: repeatDays,
            sound: sound,
            volume: volume,
            snoozeEnabled: snoozeEnabled,
            snoozeDurationMinutes: snoozeDurationMinutes,
            missionType: missionType,
            difficulty: difficulty,
            problemCount: problemCount,
            category: category,
            createdAt: alarmToEdit?.createdAt ?? Date()
        )

        onSave(alarm)
        dismiss()
    }
}
