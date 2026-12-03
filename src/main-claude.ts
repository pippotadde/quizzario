// Entry point of the claude.ai build. The order is deliberate: the platform must exist before ui/store.ts is evaluated.
import "./platform-claude";
import "./boot";
