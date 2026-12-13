// Builds the app icons from the squared artwork; the one-colour and splash icons use the splash.py render.
// Run: python3 icon_square.py, then swift icons.swift NIBO_RENDER_PNG IMAGES_DIR icon-square.png '#RRGGBB'
import AppKit

let args = CommandLine.arguments
let source = NSImage(contentsOfFile: args[1])!.cgImage(forProposedRect: nil, context: nil, hints: nil)!
let out = args[2] + "/"
let size = 1024
func color(_ hex: Int) -> CGColor { CGColor(red: CGFloat(hex >> 16) / 255, green: CGFloat((hex >> 8) & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: 1) }

func save(_ name: String, _ px: Int = size, _ draw: (CGContext) -> Void) {
    let ctx = CGContext(data: nil, width: px, height: px, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.interpolationQuality = .high
    ctx.scaleBy(x: CGFloat(px) / CGFloat(size), y: CGFloat(px) / CGFloat(size))
    draw(ctx)
    try! NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out + name))
}
// the rendered face (centred 590 px from the top of the render) at `zoom`, placed in the middle
func nibo(_ ctx: CGContext, _ zoom: CGFloat) {
    let w = CGFloat(size) * zoom
    ctx.draw(source, in: CGRect(x: 512 - 512 * zoom, y: 512 - (CGFloat(size) - 570) * zoom, width: w, height: w))
}
// The owner's artwork, already squared by icon_square.py
let art = NSImage(contentsOfFile: args[3])!.cgImage(forProposedRect: nil, context: nil, hints: nil)!
let hex = Int(args[4].dropFirst(), radix: 16)!
func background(_ ctx: CGContext) {
    ctx.setFillColor(color(hex))
    ctx.fill(CGRect(x: 0, y: 0, width: size, height: size))
}
// the artwork `width` wide, `lift` above the bottom, its top and sides faded into the background
func owner(_ ctx: CGContext, _ width: CGFloat, _ lift: CGFloat, fade: CGFloat) {
    let box = CGRect(x: (CGFloat(size) - width) / 2, y: lift, width: width, height: width)
    ctx.saveGState()
    if fade > 0 {
        ctx.setShadow(offset: .zero, blur: 0)
        let mask = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
        for step in 0...Int(fade) {
            mask.setFillColor(gray: CGFloat(step) / fade, alpha: 1)
            let k = CGFloat(step)
            mask.fill(CGRect(x: box.minX + k, y: box.minY, width: box.width - 2 * k, height: box.height - k))
        }
        ctx.clip(to: CGRect(x: 0, y: 0, width: size, height: size), mask: mask.makeImage()!)
    }
    ctx.draw(art, in: box)
    ctx.restoreGState()
}
save("icon.png") { owner($0, 1024, 0, fade: 0) }
save("favicon.png", 48) { owner($0, 1024, 0, fade: 0) }
// Android crops adaptive icons to a circle or squircle, so the artwork sits smaller, inside it
save("android-icon-background.png") { background($0) }
save("android-icon-foreground.png") { owner($0, 660, 178, fade: 16) }
save("android-icon-monochrome.png") { ctx in
    nibo(ctx, 0.86)
    ctx.setBlendMode(.sourceIn)
    ctx.setFillColor(color(0xffffff))
    ctx.fill(CGRect(x: 0, y: 0, width: size, height: size))
}
save("splash-icon.png") { nibo($0, 0.8) }
