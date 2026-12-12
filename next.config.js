// pdf-parse has debug/test code that runs at module-load time and trips
// over Next's webpack bundling (it tries to read its own test fixture
// file, which isn't part of the bundle) — excluding it from bundling and
// requiring it normally at runtime avoids that entirely.
const nextConfig = {
  serverExternalPackages: ['pdf-parse'],
};

export default nextConfig;
