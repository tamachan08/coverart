import html2canvas from 'html2canvas';
import './style.css';

// ============================================
// PASSWORD PROTECTION SYSTEM
// ============================================

const CORRECT_PASSWORD = 'coverart2024'; // ← ここでパスワードを変更できます

// Check if user is already authenticated
function checkAuth() {
  return sessionStorage.getItem('authenticated') === 'true';
}

// Show/Hide screens
function showAuthScreen() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');
}

function showMainApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
}

// Handle authentication
function handleAuth(event) {
  event.preventDefault();

  const passwordInput = document.getElementById('password-input');
  const errorEl = document.getElementById('auth-error');
  const password = passwordInput.value.trim();

  if (password === CORRECT_PASSWORD) {
    // Success!
    sessionStorage.setItem('authenticated', 'true');
    errorEl.textContent = '';
    passwordInput.value = '';

    // Smooth transition
    const authScreen = document.getElementById('auth-screen');
    authScreen.style.opacity = '0';
    authScreen.style.transition = 'opacity 0.3s ease';

    setTimeout(() => {
      showMainApp();
      authScreen.style.opacity = '1';
    }, 300);
  } else {
    // Failed
    errorEl.textContent = '⚠️ Invalid access code. Please try again.';
    passwordInput.value = '';
    passwordInput.focus();

    // Shake animation
    passwordInput.style.animation = 'none';
    setTimeout(() => {
      passwordInput.style.animation = 'shake 0.4s ease';
    }, 10);
  }
}

// Handle logout
function handleLogout() {
  if (confirm('Are you sure you want to logout?')) {
    sessionStorage.removeItem('authenticated');

    const app = document.getElementById('app');
    app.style.opacity = '0';
    app.style.transition = 'opacity 0.3s ease';

    setTimeout(() => {
      showAuthScreen();
      app.style.opacity = '1';
    }, 300);
  }
}

// Initialize authentication on page load
window.addEventListener('DOMContentLoaded', () => {
  // Setup auth form
  const authForm = document.getElementById('auth-form');
  const logoutBtn = document.getElementById('logout-btn');

  authForm.addEventListener('submit', handleAuth);
  logoutBtn.addEventListener('click', handleLogout);

  // Check authentication status
  if (checkAuth()) {
    showMainApp();
  } else {
    showAuthScreen();
  }
});

// ============================================
// MAIN APPLICATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Controls
  const modeBtns = document.querySelectorAll('.toggle-btn');
  const sourceControls = document.querySelectorAll('.source-controls');

  const bgColorInput = document.getElementById('bg-color'); // Kept for reference but unused in UI
  const titleInput = document.getElementById('title-text');
  const artistInput = document.getElementById('artist-text');
  const genreInput = document.getElementById('genre-input');
  const styleSelect = document.getElementById('style-select');
  const lyricsInput = document.getElementById('lyrics-text');
  const generateBtn = document.getElementById('generate-btn');
  const downloadBtn = document.getElementById('download-btn');
  const imageUpload = document.getElementById('image-upload');

  const coverPreview = document.getElementById('cover-preview');
  const previewTitle = document.getElementById('preview-title');
  const previewArtist = document.getElementById('preview-artist');

  const aiPromptInput = document.getElementById('ai-prompt');

  // State
  let currentMode = 'ai'; // 'ai', 'upload'

  // --- Event Listeners ---

  // Font Size Controls
  function updateFontSize(element, change) {
    const currentSize = parseFloat(window.getComputedStyle(element).fontSize);
    const newSize = Math.max(10, currentSize + change); // Min 10px
    element.style.fontSize = `${newSize}px`;
  }

  document.getElementById('title-size-up').addEventListener('click', () => updateFontSize(previewTitle, 4));
  document.getElementById('title-size-down').addEventListener('click', () => updateFontSize(previewTitle, -4));
  document.getElementById('artist-size-up').addEventListener('click', () => updateFontSize(previewArtist, 4));
  document.getElementById('artist-size-down').addEventListener('click', () => updateFontSize(previewArtist, -4));

  // Mode Switching
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update UI
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Show/Hide Controls
      const mode = btn.id.replace('mode-', '');
      currentMode = mode;

      sourceControls.forEach(el => el.classList.add('hidden'));
      document.getElementById(`controls-${mode}`).classList.remove('hidden');
    });
  });

  // AI Generate
  generateBtn.addEventListener('click', () => {
    generateAIArt();
  });

  // File Upload
  imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setBackgroundImage(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  });

  // Text Inputs
  titleInput.addEventListener('input', (e) => {
    previewTitle.textContent = e.target.value || 'Album Title';
  });

  artistInput.addEventListener('input', (e) => {
    previewArtist.textContent = e.target.value || 'Artist Name';
  });

  // Position State
  let titlePos = { x: 0, y: 0 };
  let artistPos = { x: 0, y: 0 };

  function updatePosition(element, pos) {
    element.style.translate = `${pos.x}px ${pos.y}px`;
  }

  // Title Controls
  document.getElementById('title-up').addEventListener('click', () => { titlePos.y -= 10; updatePosition(previewTitle, titlePos); });
  document.getElementById('title-down').addEventListener('click', () => { titlePos.y += 10; updatePosition(previewTitle, titlePos); });
  document.getElementById('title-left').addEventListener('click', () => { titlePos.x -= 10; updatePosition(previewTitle, titlePos); });
  document.getElementById('title-right').addEventListener('click', () => { titlePos.x += 10; updatePosition(previewTitle, titlePos); });
  document.getElementById('title-reset').addEventListener('click', () => { titlePos = { x: 0, y: 0 }; updatePosition(previewTitle, titlePos); });

  // Artist Controls
  document.getElementById('artist-up').addEventListener('click', () => { artistPos.y -= 10; updatePosition(previewArtist, artistPos); });
  document.getElementById('artist-down').addEventListener('click', () => { artistPos.y += 10; updatePosition(previewArtist, artistPos); });
  document.getElementById('artist-left').addEventListener('click', () => { artistPos.x -= 10; updatePosition(previewArtist, artistPos); });
  document.getElementById('artist-right').addEventListener('click', () => { artistPos.x += 10; updatePosition(previewArtist, artistPos); });
  document.getElementById('artist-reset').addEventListener('click', () => { artistPos = { x: 0, y: 0 }; updatePosition(previewArtist, artistPos); });

  // Download
  downloadBtn.addEventListener('click', async () => {
    try {
      const canvas = await html2canvas(coverPreview, {
        useCORS: true,
        scale: 2,
        backgroundColor: null
      });
      const link = document.createElement('a');
      link.download = 'cover-art.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Download failed:', err);
      alert('Could not download image. Try right-clicking and "Save Image As".');
    }
  });

  // --- Functions ---

  function setBackgroundImage(url) {
    coverPreview.style.backgroundImage = `url('${url}')`;
  }

  async function generateAIArt() {
    const genreText = genreInput.value || 'Music';
    const visualStyle = styleSelect.value;
    const lyrics = lyricsInput.value;
    const title = titleInput.value || 'Album Title';

    // UI Feedback
    generateBtn.textContent = 'Analyzing & Painting...';
    generateBtn.disabled = true;

    // 1. Analyze Lyrics & Construct Prompt via AI
    let finalPrompt = aiPromptInput.value;

    if (lyrics) {
      try {
        generateBtn.textContent = 'AI is reading lyrics...';

        const promptSystemMsg = `You are a VISIONARY AI Art Director specializing in FANTASTICAL album cover art.
            
            Task: Create a UNIQUE, ARTISTIC, and CAPTIVATING image prompt based on the provided Song Lyrics.
            Input Context: Genre: ${genreText}, Style: ${visualStyle}, Lyrics: ${lyrics}
            
            Instructions: 
            - Go BEYOND the literal. Create IMAGINATIVE, SURREAL, DREAMLIKE interpretations.
            - Think like a FINE ART photographer or concept artist.
            - Extract visual elements but ADD artistic flair (unusual angles, magical lighting, unexpected compositions).
            - Use VIVID, SPECIFIC imagery: "ethereal figure dissolving into starlight", "crystalline city suspended in void", "bioluminescent forest with floating islands".
            - Incorporate FANTASY elements: magical realism, otherworldly atmospheres, impossible geometries.
            - Focus on MOOD and EMOTION through visuals, not just description.
            - Avoid generic/cliché imagery. Be BOLD and ORIGINAL.
            - Output ONLY the raw prompt text in English.
            - Keep it under 80 words (pack in maximum visual detail).
            - IMPORTANT: The image must be purely visual art. DO NOT describe any text, letters, or words in the image.`;

        const promptRes = await fetch('https://text.pollinations.ai/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'system', content: promptSystemMsg }, { role: 'user', content: 'Create a fantastical, unique image prompt.' }]
          })
        });

        if (promptRes.ok) {
          finalPrompt = await promptRes.text();
          finalPrompt = finalPrompt.replace(/^"|"$/g, '').trim();
        }

      } catch (error) {
        console.warn('AI Generation failed:', error);
        // Fallback
        const visualKeywords = analyzeLyricsToKeywords(lyrics);
        finalPrompt = constructPrompt(genreText, visualStyle, visualKeywords, title);
      }
    } else {
      const visualKeywords = analyzeLyricsToKeywords('');
      finalPrompt = constructPrompt(genreText, visualStyle, visualKeywords, title);
    }

    aiPromptInput.value = finalPrompt;

    // 2. Generate Image FIRST
    let cleanPrompt = finalPrompt.replace(/[^a-zA-Z0-9,.\s-]/g, '');
    const safePrompt = cleanPrompt.substring(0, 600); // Increased from 400 to 600

    const encodedPrompt = encodeURIComponent(safePrompt);
    const seed = Math.floor(Math.random() * 10000);
    // Use flux-1.1-pro for higher quality (closer to Midjourney quality)
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&seed=${seed}&nologo=true&model=flux-1.1-pro`;

    console.log('Generating Image URL:', imageUrl);

    const img = new Image();
    img.crossOrigin = 'Anonymous';

    img.onload = async () => {
      setBackgroundImage(imageUrl);

      // 3. NOW generate CSS AND LAYOUT based on the image prompt
      generateBtn.textContent = 'Designing typography...';
      try {
        const cssSystemMsg = `You are a PROFESSIONAL Album Cover Typography Designer (Grammy/Platinum level).
          
          CONTEXT:
          Image Description: "${finalPrompt}"
          Genre: "${genreText}"
          Album Title: "${titleInput.value || 'Album Title'}"
          Artist Name: "${artistInput.value || 'Artist Name'}"
          
          TASK: Create PROFESSIONAL-GRADE, READABLE CSS for #preview-title and #preview-artist.
          
          Available Fonts: 'Rubik Mono One', 'Bangers', 'Creepster', 'Monoton', 'Alfa Slab One', 'Cinzel', 'Orbitron', 'Righteous', 'Permanent Marker'.
          
          CRITICAL REQUIREMENTS:
          
          1. READABILITY IS PARAMOUNT:
             - Text MUST be clearly visible against ANY background.
             - Use STRONG OUTLINES (-webkit-text-stroke: 2px to 4px in contrasting color).
             - Use MULTIPLE TEXT-SHADOWS for depth AND legibility (dark shadows behind bright text, or vice versa).
             - HIGH CONTRAST is required.
             - NO backgrounds on text elements.
          
          2. PROFESSIONAL DESIGN:
             - Title: BOLD, ICONIC, eye-catching. Main focus.
             - Artist: SMALLER, subtle, complements title without competing.
             - Extract dominant colors from image description for accents, BUT ensure text remains readable.
          
          3. TECHNIQUES (all must enhance readability):
             - Gradients: If used, ensure they're vibrant and contrast with background.
             - Outlines: ESSENTIAL. Use thick strokes (2-4px) in black/white depending on bg.
             - Shadows: Layered for 3D effect AND readability (e.g., 0 0 20px #000, 0 0 40px #000).
             - Letter-spacing: For impact and clarity.
          
          4. PLACEMENT RECOMMENDATION:
             - Analyze image: Where is visual focus? Where is open/dark space?
             - Recommend ONE layout that maximizes readability:
               * "top-center" - For bottom-heavy/busy images
               * "center" - For edge-focused images with clear center
               * "bottom-center" - For top-heavy images
               * "top-left" - For right-heavy focal points
               * "bottom-right" - For left-heavy focal points
          
          OUTPUT FORMAT (IMPORTANT):
          First line: LAYOUT: [your chosen layout]
          Then: CSS code only.
          
          DO NOT set font-size (handled externally).
          DO NOT set background or background-image or background-color on text.
          NO ANIMATIONS.
          
          Example:
          LAYOUT: bottom-center
          #preview-title { 
            font-family: 'Bangers', cursive;
            color: #fff;
            -webkit-text-stroke: 3px #000;
            text-shadow: 0 0 20px #000, 0 0 40px #000;
            letter-spacing: 2px;
          }
          #preview-artist { 
            color: #fff;
            -webkit-text-stroke: 2px #000;
            text-shadow: 0 4px 10px rgba(0,0,0,0.8);
          }`;

        const cssRes = await fetch('https://text.pollinations.ai/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'system', content: cssSystemMsg }, { role: 'user', content: 'Design readable, professional typography with layout recommendation.' }]
          })
        });

        if (cssRes.ok) {
          let response = await cssRes.text();
          response = response.replace(/```css|```/g, '').trim();

          // Extract layout recommendation
          let layoutRecommendation = 'center'; // default
          const layoutMatch = response.match(/LAYOUT:\s*(\S+)/i);
          if (layoutMatch) {
            layoutRecommendation = layoutMatch[1].trim();
            response = response.replace(/LAYOUT:.*\n?/i, ''); // Remove layout line from CSS
          }

          let cssText = response;
          // Clean up unwanted properties
          cssText = cssText.replace(/font-size:[^;]+;/g, '');
          cssText = cssText.replace(/animation:[^;]+;/g, '');
          cssText = cssText.replace(/transition:[^;]+;/g, '');
          cssText = cssText.replace(/@keyframes[\s\S]*?}/g, '');
          // Remove background properties (causing box around text)
          cssText = cssText.replace(/background:[^;]+;/g, '');
          cssText = cssText.replace(/background-color:[^;]+;/g, '');
          cssText = cssText.replace(/background-image:[^;]+;/g, '');
          cssText = cssText.replace(/padding:[^;]+;/g, '');
          cssText = cssText.replace(/border-radius:[^;]+;/g, '');
          applyAIStyle(cssText);

          // Apply recommended layout
          applyDynamicLayout(layoutRecommendation);
        }
      } catch (error) {
        console.warn('CSS generation failed:', error);
        const mood = analyzeMood(lyrics || genreText);
        const theme = getTheme(genreText, mood);
        applyAdvancedLogoDesign(theme);
        applyRandomLayout();
      }

      generateBtn.textContent = '✨ Analyze & Generate Art';
      generateBtn.disabled = false;
    };

    img.onerror = () => {
      console.error('Image Load Error. URL:', imageUrl);
      alert('Failed to load AI image. Retrying with simpler prompt...');

      // Auto-retry with very simple prompt
      const retryUrl = `https://image.pollinations.ai/prompt/abstract%20album%20art?width=1024&height=1024&seed=${seed}&nologo=true&model=flux-1.1-pro`;
      setBackgroundImage(retryUrl);

      generateBtn.textContent = '✨ Analyze & Generate Art';
      generateBtn.disabled = false;
    };

    img.src = imageUrl;
  }

  // New function: Apply dynamic layout based on AI recommendation
  function applyDynamicLayout(layout) {
    const container = document.querySelector('.cover-content');

    // Reset
    container.style.cssText = '';
    container.className = 'cover-content';
    titlePos = { x: 0, y: 0 };
    artistPos = { x: 0, y: 0 };
    previewTitle.style.translate = '0px 0px';
    previewArtist.style.translate = '0px 0px';
    previewTitle.style.margin = '0';
    previewTitle.style.position = 'static';
    previewArtist.style.margin = '0';
    previewArtist.style.position = 'static';

    container.style.width = '100%';
    container.style.height = '100%';
    container.style.position = 'relative';
    container.style.padding = '2rem';
    container.style.boxSizing = 'border-box';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';

    switch (layout) {
      case 'top-center':
        container.style.justifyContent = 'flex-start';
        container.style.paddingTop = '10%';
        previewTitle.style.textAlign = 'center';
        previewArtist.style.textAlign = 'center';
        previewTitle.style.marginBottom = '1rem';
        break;
      case 'bottom-center':
        container.style.justifyContent = 'flex-end';
        container.style.paddingBottom = '10%';
        previewTitle.style.textAlign = 'center';
        previewArtist.style.textAlign = 'center';
        previewTitle.style.marginBottom = '1rem';
        break;
      case 'top-left':
        container.style.alignItems = 'flex-start';
        container.style.justifyContent = 'flex-start';
        container.style.paddingTop = '10%';
        container.style.paddingLeft = '5%';
        previewTitle.style.textAlign = 'left';
        previewArtist.style.textAlign = 'left';
        previewTitle.style.marginBottom = '1rem';
        break;
      case 'bottom-right':
        container.style.alignItems = 'flex-end';
        container.style.justifyContent = 'flex-end';
        container.style.paddingBottom = '10%';
        container.style.paddingRight = '5%';
        previewTitle.style.textAlign = 'right';
        previewArtist.style.textAlign = 'right';
        previewTitle.style.marginBottom = '1rem';
        break;
      case 'center':
      default:
        container.style.justifyContent = 'center';
        previewTitle.style.textAlign = 'center';
        previewArtist.style.textAlign = 'center';
        previewTitle.style.marginBottom = '1rem';
        break;
    }

    setTimeout(() => {
      fitTextToContainer(previewTitle);
      fitTextToContainer(previewArtist);
    }, 50);
  }


  function applyAIStyle(css) {
    let styleTag = document.getElementById('ai-logo-style');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ai-logo-style';
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = css;

    previewTitle.className = '';
    previewArtist.className = '';

    // Ensure text fits after AI style
    setTimeout(() => {
      fitTextToContainer(previewTitle);
      fitTextToContainer(previewArtist);
    }, 50);
  }

  function applyRandomLayout() {
    const container = document.querySelector('.cover-content');

    // Reset Layout Styles
    container.style.cssText = '';
    container.className = 'cover-content';

    // Reset Position State
    titlePos = { x: 0, y: 0 };
    artistPos = { x: 0, y: 0 };
    previewTitle.style.translate = '0px 0px';
    previewArtist.style.translate = '0px 0px';

    // Reset margins and positioning
    previewTitle.style.margin = '0';
    previewTitle.style.position = 'static';
    previewTitle.style.textAlign = 'center';

    previewArtist.style.margin = '0';
    previewArtist.style.position = 'static';
    previewArtist.style.textAlign = 'center';

    // Apply "Center-Top" Layout
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.position = 'relative';
    container.style.padding = '2rem';
    container.style.boxSizing = 'border-box';

    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'flex-start'; // Align to top
    container.style.paddingTop = '30%'; // Push down to "slightly above center"

    previewTitle.style.marginBottom = '1rem';

    // Ensure text fits after layout
    setTimeout(() => {
      fitTextToContainer(previewTitle);
      fitTextToContainer(previewArtist);
    }, 50);
  }

  function fitTextToContainer(element) {
    const container = document.querySelector('.cover-content');
    const padding = 32; // 2rem padding
    const maxWidth = container.clientWidth - padding * 2;
    const maxHeight = container.clientHeight - padding * 2;

    let fontSize = parseFloat(window.getComputedStyle(element).fontSize);

    let iterations = 0;

    // Only reduce if overflowing
    while (iterations < 50 && fontSize > 12) {
      const rect = element.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      const isOverflowingWidth = rect.width > maxWidth;
      const isOverflowingHeight = rect.height > maxHeight;

      const isOffLeft = rect.left < containerRect.left;
      const isOffRight = rect.right > containerRect.right;
      const isOffTop = rect.top < containerRect.top;
      const isOffBottom = rect.bottom > containerRect.bottom;

      if (isOverflowingWidth || isOverflowingHeight || isOffLeft || isOffRight || isOffTop || isOffBottom) {
        fontSize -= 1;
        element.style.fontSize = `${fontSize}px`;
      } else {
        break;
      }
      iterations++;
    }
  }

  function analyzeLyricsToKeywords(text) {
    if (!text) return [];
    const words = text.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").split(/\s+/);
    const visualDictionary = {
      'love': ['warm colors', 'soft lighting', 'romantic atmosphere', 'hearts'],
      'pain': ['dark', 'shattered glass', 'rain', 'monochrome'],
      'happy': ['bright', 'sunshine', 'vibrant colors', 'balloons'],
      'sad': ['blue tones', 'rain', 'lonely figure', 'fog'],
      'party': ['neon lights', 'confetti', 'disco ball', 'crowd'],
      'night': ['stars', 'moon', 'city lights', 'dark blue'],
      'summer': ['beach', 'sun', 'palm trees', 'ocean'],
      'winter': ['snow', 'ice', 'cold blue', 'mountains'],
      'rain': ['heavy rain', 'wet streets', 'reflections', 'cinematic rain'],
      'fire': ['flames', 'smoke', 'orange and red', 'burning'],
      'dream': ['surreal', 'clouds', 'pastel colors', 'floating'],
      'space': ['galaxy', 'stars', 'nebula', 'astronaut'],
      'city': ['skyscrapers', 'traffic', 'urban', 'street lights'],
      'nature': ['forest', 'flowers', 'greenery', 'mountains'],
      'ocean': ['waves', 'blue water', 'sea foam', 'underwater']
    };

    let keywords = [];
    words.forEach(word => {
      if (visualDictionary[word]) {
        keywords.push(...visualDictionary[word]);
      }
    });

    // Shuffle and pick 3
    keywords = keywords.sort(() => 0.5 - Math.random()).slice(0, 3);

    return [...new Set(keywords)];
  }

  function analyzeMood(text) {
    if (!text) return 'neutral';
    const moodKeywords = {
      'energetic': ['dance', 'party', 'fast', 'run', 'jump', 'beat'],
      'melancholic': ['sad', 'cry', 'tears', 'alone', 'pain', 'lost'],
      'aggressive': ['fight', 'anger', 'hate', 'burn', 'kill', 'scream'],
      'calm': ['sleep', 'dream', 'quiet', 'peace', 'slow', 'relax']
    };

    let scores = { energetic: 0, melancholic: 0, aggressive: 0, calm: 0 };
    const words = text.toLowerCase().split(/\s+/);

    words.forEach(word => {
      for (const [mood, keywords] of Object.entries(moodKeywords)) {
        if (keywords.includes(word)) scores[mood]++;
      }
    });

    return Object.keys(scores).reduce((a, b) => scores[a] > scores[b] ? a : b);
  }

  function getTheme(genre, mood) {
    // Just a helper for fallback logo design
    return 'modern';
  }

  function applyAdvancedLogoDesign(theme) {
    // Fallback function if AI CSS fails
    // We can just call applyRandomLayout here as a baseline
    applyRandomLayout();
  }

  function constructPrompt(genre, style, keywords, title) {
    // Fallback prompt constructor
    const angles = ['wide angle', 'close up', 'low angle shot', 'aerial view', 'dutch angle'];
    const lighting = ['cinematic lighting', 'natural light', 'neon lights', 'golden hour', 'studio lighting', 'dark moody lighting'];

    const randomAngle = angles[Math.floor(Math.random() * angles.length)];
    const randomLighting = lighting[Math.floor(Math.random() * lighting.length)];

    let prompt = `Album cover art, ${keywords.join(', ')}, ${genre} music style, ${style} visual style, ${randomAngle}, ${randomLighting}, high quality, 8k resolution`;
    return prompt;
  }

  // Initialize
  updatePosition(previewTitle, titlePos);
  updatePosition(previewArtist, artistPos);
});
