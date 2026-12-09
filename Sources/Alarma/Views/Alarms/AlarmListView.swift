import SwiftUI

public struct AlarmListView: View {
    @Bindable public var viewModel: AlarmViewModel
    @State private var editingAlarm: Alarm?
    @State private var isShowingNewSheet: Bool = false

    #if os(iOS)
    @Environment(\.editMode) private var editMode
    #endif

    public init(viewModel: AlarmViewModel) {
        self.viewModel = viewModel
    }

    public var body: some View {
        NavigationStack {
            Group {
                if viewModel.alarms.isEmpty {
                    emptyStateView
                } else {
                    List {
                        // Hero Next Alarm Countdown
                        if let next = viewModel.nextActiveAlarm {
                            Section {
                                nextAlarmBanner(next)
                                    .listRowInsets(EdgeInsets())
                                    .listRowBackground(Color.clear)
                            }
                        }

                        // Alarms Section (Apple Clock grouped style)
                        Section {
                            ForEach(viewModel.alarms) { alarm in
                                AlarmRowView(
                                    alarm: alarm,
                                    isSelected: viewModel.selectedAlarm?.id == alarm.id,
                                    onToggle: {
                                        viewModel.toggleAlarm(alarm)
                                    },
                                    onTestSound: {
                                        viewModel.previewSound(alarm.sound, volume: alarm.volume)
                                    },
                                    onTriggerChallenge: {
                                        viewModel.triggerAlarm(alarm)
                                    },
                                    onSelect: {
                                        editingAlarm = alarm
                                    }
                                )
                                .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 4, trailing: 16))
                                .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                                    Button(role: .destructive) {
                                        viewModel.deleteAlarm(alarm)
                                    } label: {
                                        Label("Eliminar", systemImage: "trash")
                                    }

                                    Button {
                                        viewModel.duplicateAlarm(alarm)
                                    } label: {
                                        Label("Duplicar", systemImage: "doc.on.doc")
                                    }
                                    .tint(.blue)
                                }
                                .swipeActions(edge: .leading) {
                                    Button {
                                        viewModel.triggerAlarm(alarm)
                                    } label: {
                                        Label("Probar Reto", systemImage: "bolt.fill")
                                    }
                                    .tint(.orange)

                                    Button {
                                        viewModel.previewSound(alarm.sound, volume: alarm.volume)
                                    } label: {
                                        Label("Escuchar", systemImage: "speaker.wave.2.fill")
                                    }
                                    .tint(.indigo)
                                }
                                .contextMenu {
                                    Button {
                                        viewModel.triggerAlarm(alarm)
                                    } label: {
                                        Label("Probar Alarma y Reto", systemImage: "bolt.fill")
                                    }

                                    Button {
                                        editingAlarm = alarm
                                    } label: {
                                        Label("Editar", systemImage: "pencil")
                                    }

                                    Button {
                                        viewModel.duplicateAlarm(alarm)
                                    } label: {
                                        Label("Duplicar", systemImage: "doc.on.doc")
                                    }

                                    Button(role: .destructive) {
                                        viewModel.deleteAlarm(alarm)
                                    } label: {
                                        Label("Eliminar", systemImage: "trash")
                                    }
                                }
                            }
                            .onDelete { indexSet in
                                for index in indexSet {
                                    let alarm = viewModel.alarms[index]
                                    viewModel.deleteAlarm(alarm)
                                }
                            }
                        } header: {
                            Text("Todas las alarmas (\(viewModel.alarms.count))")
                                .font(.system(size: 14, weight: .semibold))
                                .foregroundStyle(.secondary)
                        }
                    }
                    #if os(iOS)
                    .listStyle(.insetGrouped)
                    #else
                    .listStyle(.plain)
                    #endif
                }
            }
            .navigationTitle("Alarmas")
            .toolbar {
                #if os(iOS)
                ToolbarItem(placement: .topBarLeading) {
                    EditButton()
                        .foregroundStyle(Color.orange)
                }

                ToolbarItemGroup(placement: .topBarTrailing) {
                    toolbarTrailingItems
                }
                #else
                ToolbarItem(placement: .primaryAction) {
                    toolbarTrailingItems
                }
                #endif
            }
            .sheet(isPresented: $isShowingNewSheet) {
                AlarmEditSheet { newAlarm in
                    viewModel.saveAlarm(newAlarm)
                }
            }
            .sheet(item: $editingAlarm) { alarm in
                AlarmEditSheet(alarmToEdit: alarm, onSave: { updated in
                    viewModel.saveAlarm(updated)
                }, onDelete: {
                    viewModel.deleteAlarm(alarm)
                })
            }
        }
    }

    @ViewBuilder
    private var toolbarTrailingItems: some View {
        HStack(spacing: 12) {
            Menu {
                ForEach(AppTheme.allCases) { theme in
                    Button {
                        viewModel.selectedTheme = theme
                    } label: {
                        HStack {
                            Label(theme.rawValue, systemImage: theme.iconName)
                            if viewModel.selectedTheme == theme {
                                Image(systemName: "checkmark")
                            }
                        }
                    }
                }
            } label: {
                Image(systemName: viewModel.selectedTheme.iconName)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color.orange)
            }
            .accessibilityLabel("Seleccionar tema de la app")

            Button {
                viewModel.isShowingChatSheet = true
            } label: {
                Image(systemName: "sparkles")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color.purple)
            }
            .accessibilityLabel("Consultar asistente IA")

            Button {
                isShowingNewSheet = true
            } label: {
                Image(systemName: "plus")
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(Color.orange)
            }
            .accessibilityLabel("Añadir nueva alarma")
        }
    }

    private var emptyStateView: some View {
        VStack(spacing: 16) {
            Spacer()

            Image(systemName: "alarm")
                .font(.system(size: 64, weight: .ultraLight))
                .foregroundStyle(.secondary.opacity(0.7))

            Text("No hay alarmas")
                .font(.system(size: 22, weight: .bold))
                .foregroundStyle(.primary)

            Text("Toca el botón + en la esquina superior para programar tu primera alarma con retos interactivos.")
                .font(.system(size: 14))
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)

            Button {
                isShowingNewSheet = true
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "plus")
                    Text("Añadir alarma")
                }
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(.white)
                .padding(.horizontal, 22)
                .padding(.vertical, 12)
                .background(Color.orange)
                .clipShape(Capsule())
            }
            .padding(.top, 8)

            Spacer()
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        #if os(iOS)
        .background(Color(uiColor: .systemGroupedBackground))
        #endif
    }

    private func nextAlarmBanner(_ alarm: Alarm) -> some View {
        HStack(spacing: 14) {
            Image(systemName: "bell.badge.fill")
                .font(.system(size: 24))
                .foregroundStyle(Color.orange)
                .padding(10)
                .background(Color.orange.opacity(0.12))
                .clipShape(Circle())

            VStack(alignment: .leading, spacing: 3) {
                Text("PRÓXIMA ALARMA")
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(Color.orange)
                    .tracking(0.6)

                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text(alarm.timeString)
                        .font(.system(size: 24, weight: .bold, design: .monospaced))
                    Text("\"\(alarm.label)\"")
                        .font(.system(size: 13))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }
            }

            Spacer()

            Button {
                viewModel.triggerAlarm(alarm)
            } label: {
                HStack(spacing: 4) {
                    Image(systemName: "bolt.fill")
                    Text("Probar")
                }
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(Color.orange)
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(Color.orange.opacity(0.14))
                .clipShape(Capsule())
            }
            .buttonStyle(.plain)
        }
        .padding(14)
        .background {
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(.ultraThinMaterial)
                .overlay(
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(Color.orange.opacity(0.2), lineWidth: 1)
                )
        }
    }
}
