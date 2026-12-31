// Use the Mac's built-in QR generator without sending the preview URL to a service.
import CoreImage
import Foundation
let data = Data(CommandLine.arguments[1].utf8)
let qr = CIFilter(name: "CIQRCodeGenerator", parameters: ["inputMessage": data, "inputCorrectionLevel": "M"])!.outputImage!
let white = CIImage(color: .white).cropped(to: qr.extent.insetBy(dx: -5, dy: -5))
let image = qr.composited(over: white).transformed(by: CGAffineTransform(scaleX: 12, y: 12))
try CIContext().writePNGRepresentation(of: image, to: URL(fileURLWithPath: CommandLine.arguments[2]), format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB())
