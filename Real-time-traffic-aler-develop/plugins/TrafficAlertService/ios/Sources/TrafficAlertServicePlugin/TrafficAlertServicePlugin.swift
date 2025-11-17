import Foundation
import Capacitor

/**
 * Please read the Capacitor iOS Plugin Development Guide
 * here: https://capacitorjs.com/docs/plugins/ios
 */
@objc(TrafficAlertServicePlugin)
public class TrafficAlertServicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TrafficAlertServicePlugin"
    public let jsName = "TrafficAlertService"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "echo", returnType: CAPPluginReturnPromise)
    ]
    private let implementation = TrafficAlertService()

    @objc func echo(_ call: CAPPluginCall) {
        let value = call.getString("value") ?? ""
        call.resolve([
            "value": implementation.echo(value)
        ])
    }
}
