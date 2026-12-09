import SwiftUI

public struct AlarmRowView: View {
    public let alarm: Alarm
    public let isSelected: Bool
    public let onToggle: () -> Void
    public let onTestSound: () -> Void
    public let onTriggerChallenge: () -> Void
    public let onSelect: () -> Void

    public init(
        alarm: Alarm,
        isSelected: Bool = false,
        onToggle: @escaping () -> Void,
        onTestSound: @escaping () -> Void = {},
        onTriggerChallenge: @escaping () -> Void = {},
        onSelect: @escaping () -> Void
    ) {
        self.alarm = alarm
        self.isSelected = isSelected
        self.onToggle = onToggle
        self.onTestSound = onTestSound
        self.onTriggerChallenge = onTriggerChallenge
        self.onSelect = onSelect
    }

    public var body: some View {
        Button(action: onSelect) {
            HStack(alignment: .center, spacing: 16) {
                VStack(alignment: .leading, spacing: 4) {
                    // Apple Clock massive digital time with AM/PM
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text(alarm.timeString)
                            .font(.system(size: 48, weight: alarm.isEnabled ? .light : .thin, design: .default))
                            .foregroundStyle(alarm.isEnabled ? Color.primary : Color.secondary.opacity(0.45))
                            .monospacedDigit()

                        Text(alarm.isPM ? "p.m." : "a.m.")
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(alarm.isEnabled ? Color.orange : Color.secondary.opacity(0.45))
                    }

                    // Label & repeat schedule in Apple Clock format
                    HStack(spacing: 5) {
                        Text(alarm.label)
                            .font(.system(size: 14, weight: .regular))
                            .foregroundStyle(alarm.isEnabled ? Color.primary : Color.secondary)

                        Text(",")
                            .foregroundStyle(.secondary)

                        Text(alarm.formattedRepeatDays)
                            .font(.system(size: 14, weight: .regular))
                            .foregroundStyle(.secondary)
                    }

                    // Anti-sleep challenge & Snooze indicator badges
                    if alarm.missionType != .none || alarm.snoozeEnabled {
                        HStack(spacing: 6) {
                            if alarm.missionType != .none {
                                HStack(spacing: 3) {
                                    Image(systemName: alarm.missionType.iconName)
                                        .font(.system(size: 10))
                                    Text("\(alarm.missionType.rawValue) (\(alarm.difficulty.rawValue))")
                                        .font(.system(size: 10, weight: .semibold))
                                }
                                .padding(.horizontal, 7)
                                .padding(.vertical, 3)
                                .foregroundStyle(Color.purple)
                                .background(Color.purple.opacity(0.12))
                                .clipShape(Capsule())
                            }

                            if alarm.snoozeEnabled {
                                HStack(spacing: 3) {
                                    Image(systemName: "clock.arrow.circlepath")
                                        .font(.system(size: 9))
                                    Text("\(alarm.snoozeDurationMinutes)m")
                                        .font(.system(size: 10, weight: .medium))
                                }
                                .padding(.horizontal, 6)
                                .padding(.vertical, 3)
                                .foregroundStyle(.secondary)
                                .background(Color.secondary.opacity(0.12))
                                .clipShape(Capsule())
                            }
                        }
                        .padding(.top, 2)
                    }
                }

                Spacer()

                // Standard iOS Green Switch with accessible touch target
                Toggle("", isOn: Binding(
                    get: { alarm.isEnabled },
                    set: { _ in onToggle() }
                ))
                .labelsHidden()
                .toggleStyle(SwitchToggleStyle(tint: .green))
                .frame(minWidth: 51, minHeight: 44)
                .accessibilityLabel(alarm.isEnabled ? "Desactivar alarma \(alarm.label) de las \(alarm.timeString)" : "Activar alarma \(alarm.label) de las \(alarm.timeString)")
            }
            .padding(.vertical, 10)
            .padding(.horizontal, 16)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
