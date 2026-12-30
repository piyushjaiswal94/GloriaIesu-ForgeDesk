import SwiftUI

@main
struct ForgeDeskApp: App {
    @State private var request = ""
    var body: some Scene {
        WindowGroup {
            NavigationStack {
                Form {
                    Section("Support the studio") {
                        Text("Optional support for store registration and development. All features remain free.")
                        Link("PayPal support", destination: URL(string: "https://paypal.me/piyushjaiswal")!)
                        Link("India · UPI QR", destination: URL(string: "https://piyushjaiswal94.github.io/GloriaIesu-Studio/#support")!)
                    }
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
