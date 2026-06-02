import Foundation
import CoreImage
import AppKit

let arguments = CommandLine.arguments
let pageURL = arguments.count > 1
  ? arguments[1]
  : "https://adilevi12.github.io/soft-lantern-waltz/"
let outputURL = URL(
  fileURLWithPath: arguments.count > 2
    ? arguments[2]
    : "/Users/adi.levi/Documents/wedding/assets/qr-code.png"
)

let data = Data(pageURL.utf8)
guard let filter = CIFilter(name: "CIQRCodeGenerator") else {
  fatalError("Failed to create CIQRCodeGenerator filter.")
}

filter.setValue(data, forKey: "inputMessage")
filter.setValue("Q", forKey: "inputCorrectionLevel")

guard let qrImage = filter.outputImage?.transformed(by: CGAffineTransform(scaleX: 14, y: 14)) else {
  fatalError("Failed to generate QR image.")
}

let rep = NSCIImageRep(ciImage: qrImage)
let image = NSImage(size: rep.size)
image.addRepresentation(rep)

guard
  let tiffData = image.tiffRepresentation,
  let bitmap = NSBitmapImageRep(data: tiffData),
  let pngData = bitmap.representation(using: NSBitmapImageRep.FileType.png, properties: [:])
else {
  fatalError("Failed to render QR image to PNG.")
}

try pngData.write(to: outputURL)
print("Wrote QR code to \(outputURL.path)")
