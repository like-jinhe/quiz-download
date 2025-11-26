class AudioService {
  private context: AudioContext | null = null;
  private isMuted: boolean = false;

  constructor() {
    // Initialize strictly on user interaction to comply with browser policies
  }

  private init() {
    if (!this.context) {
      this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
  }

  private createOscillator(type: OscillatorType, frequency: number, duration: number, volume: number = 0.1, startTime: number = 0) {
    if (this.isMuted) return;
    this.init();
    if (!this.context) return;

    const osc = this.context.createOscillator();
    const gainNode = this.context.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, this.context.currentTime + startTime);
    
    gainNode.gain.setValueAtTime(volume, this.context.currentTime + startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + startTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.context.destination);

    osc.start(this.context.currentTime + startTime);
    osc.stop(this.context.currentTime + startTime + duration);
  }

  public playClick() {
    // Short, crisp high-pitch blip
    this.createOscillator('sine', 800, 0.05, 0.05);
  }

  public playHover() {
    // Very subtle tick
    this.createOscillator('triangle', 400, 0.02, 0.01);
  }

  public playSuccess() {
    // Major chord arpeggio
    this.createOscillator('sine', 523.25, 0.3, 0.1, 0);   // C5
    this.createOscillator('sine', 659.25, 0.3, 0.1, 0.1); // E5
    this.createOscillator('sine', 783.99, 0.4, 0.1, 0.2); // G5
  }

  public playError() {
    // Dissonant low chord
    this.createOscillator('sawtooth', 150, 0.3, 0.1, 0);
    this.createOscillator('sawtooth', 142, 0.3, 0.1, 0.05);
  }

  public playTick() {
    // Clock tick sound
    this.createOscillator('square', 1000, 0.03, 0.02);
  }

  public playCelebration() {
    // Victory sequence
    const now = 0;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
      this.createOscillator('triangle', freq, 0.4, 0.1, i * 0.1);
    });
  }
}

export const audioService = new AudioService();