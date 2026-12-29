import SwiftUI

@main
struct ForgeDeskApp: App {
    @State private var request = ""
    var body: some Scene {
        WindowGroup {
            NavigationStack {
                Form {
                    Section("Development request") {
                        TextEditor(text: $request).frame(minHeight: 180)
                    }
                    Section {
                        ShareLink("Share development brief", item: request)
                            .disabled(request.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    } footer: {
                        Text("Share this brief with ForgeDesk on your desktop to inspect files, run builds and review code changes.")
                    }
                }
                .navigationTitle("ForgeDesk")
            }
        }
    }
}
