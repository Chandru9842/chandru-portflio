import React, { useEffect, useRef, useState } from 'react';
import { 
  Code2, Layout, Cpu, Database, Terminal, Sliders, Palette, 
  ShieldCheck, Layers, Globe, Smartphone, Network, Braces, 
  Cloud, Lock, Settings, Activity, Sparkles 
} from 'lucide-react';
import { sanitizeSvgMarkup } from '../utils/sanitizeMedia';
import { SkeletonImage } from './SkeletonUI';
// lottie-web is loaded dynamically inside LottiePlayer to defer the 307 KB bundle

// Mapping of preset names to Lucide icons
const iconMapping: { [key: string]: React.ComponentType<any> } = {
  Code2,
  Layout,
  Cpu,
  Database,
  Terminal,
  Sliders,
  Palette,
  ShieldCheck,
  Layers,
  Globe,
  Smartphone,
  Network,
  Braces,
  Cloud,
  Lock,
  Settings,
  Activity,
  Sparkles
};

// Detect media format from base64 string or URL
export function detectMediaType(src: string): 'svg' | 'image' | 'video' | 'lottie' | 'unknown' {
  if (!src) return 'unknown';

  if (src.startsWith('data:')) {
    const mimeMatch = src.match(/^data:([^;]+);/);
    if (mimeMatch) {
      const mime = mimeMatch[1].toLowerCase();
      if (mime.includes('svg')) return 'svg';
      if (mime.includes('mp4') || mime.includes('webm') || mime.includes('ogg') || mime.includes('video')) return 'video';
      if (mime.includes('json')) return 'lottie';
      if (mime.includes('image')) return 'image';
      
      // Secondary check for text/json or octet-stream holding Lottie
      if (mime.includes('octet-stream') || mime.includes('gzip') || mime.includes('json')) {
        try {
          const base64Data = src.split(',')[1];
          const decoded = atob(base64Data);
          if (decoded.trim().startsWith('{') && decoded.trim().endsWith('}')) {
            return 'lottie';
          }
        } catch (e) {
          // Ignore
        }
      }
    }
    return 'image';
  }

  const cleanUrl = src.split('?')[0].split('#')[0].toLowerCase();
  if (cleanUrl.endsWith('.svg') || cleanUrl.endsWith('.svgz')) return 'svg';
  if (cleanUrl.endsWith('.mp4') || cleanUrl.endsWith('.webm') || cleanUrl.endsWith('.ogg')) return 'video';
  if (cleanUrl.endsWith('.json')) return 'lottie';
  if (
    cleanUrl.endsWith('.png') || 
    cleanUrl.endsWith('.jpg') || 
    cleanUrl.endsWith('.jpeg') || 
    cleanUrl.endsWith('.gif') || 
    cleanUrl.endsWith('.webp') || 
    cleanUrl.endsWith('.avif')
  ) {
    return 'image';
  }

  // Fallback check if it contains JSON markers
  if (src.trim().startsWith('{') && src.trim().endsWith('}')) {
    return 'lottie';
  }

  return 'image';
}

// 1. SvgAutoCropper for SVGs with large padding
interface SvgAutoCropperProps {
  svgUrl: string;
  className?: string;
  alt?: string;
  variant?: 'icon' | 'cover';
}

export function SvgAutoCropper({ svgUrl, className, alt, variant = 'icon' }: SvgAutoCropperProps) {
  return (
    <SkeletonImage
      src={svgUrl}
      alt={alt || 'Skill Icon'}
      containerClassName={variant === 'cover' ? 'w-full h-full' : 'w-[88%] h-[88%] flex items-center justify-center bg-transparent'}
      className={`${className || ''} ${variant === 'cover' ? 'w-full h-full object-cover' : 'w-full h-full object-contain'}`}
      referrerPolicy="no-referrer"
    />
  );
}

// 2. Lottie Player Component using lightweight, standard lottie-web
interface LottiePlayerProps {
  src: string;
  className?: string;
  variant?: 'icon' | 'cover';
}

export function LottiePlayer({ src, className, variant = 'icon' }: LottiePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<any>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    let isMounted = true;
    let animationData: any = null;

    const loadLottie = async () => {
      try {
        // Dynamic import: defers the 307 KB lottie-web bundle until actually needed
        const lottieModule = await import('lottie-web');
        const lottie = lottieModule.default;

        if (src.startsWith('data:')) {
          const parts = src.split(',');
          if (parts.length > 1) {
            const base64Data = parts[1];
            const decoded = atob(base64Data);
            animationData = JSON.parse(decoded);
          }
        } else {
          const res = await fetch(src);
          animationData = await res.json();
        }

        if (!isMounted) return;

        if (animationRef.current) {
          animationRef.current.destroy();
        }

        animationRef.current = lottie.loadAnimation({
          container: containerRef.current!,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData: animationData,
        });
      } catch (err) {
        console.error("Failed to render Lottie asset:", err);
        if (isMounted) setError(true);
      }
    };

    loadLottie();

    return () => {
      isMounted = false;
      if (animationRef.current) {
        animationRef.current.destroy();
        animationRef.current = null;
      }
    };
  }, [src]);

  if (error) {
    return (
      <div className="text-[10px] text-rose-400 font-mono text-center flex items-center justify-center h-full w-full">
        Lottie Error
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`${className} flex items-center justify-center`} 
      style={{ 
        width: variant === 'cover' ? '100%' : '88%', 
        height: variant === 'cover' ? '100%' : '88%', 
        overflow: 'hidden' 
      }}
    />
  );
}

// 3. Main Unified Media / Fallback Icon Renderer
interface SkillMediaRendererProps {
  src?: string;
  customSvg?: string;
  className?: string;
  fallbackIcon?: string;
  fallbackColor?: string;
  alt?: string;
  isSpin?: boolean;
  variant?: 'icon' | 'cover';
}

export default function SkillMediaRenderer({
  src,
  customSvg,
  className = '',
  fallbackIcon = 'Code2',
  fallbackColor = '#10b981',
  alt = 'Skill icon',
  isSpin = false,
  variant = 'icon'
}: SkillMediaRendererProps) {
  const safeInlineSvg = customSvg ? sanitizeSvgMarkup(customSvg) : '';
  if (safeInlineSvg) {
    return (
      <div
        className={`${className} flex items-center justify-center ${variant === 'cover' ? 'w-full h-full' : 'w-[88%] h-[88%]'}`}
        style={{ color: fallbackColor }}
        dangerouslySetInnerHTML={{ __html: safeInlineSvg }}
      />
    );
  }

  if (src && src.trim().toLowerCase().startsWith('<svg')) {
    const sanitizedFromSrc = sanitizeSvgMarkup(src);
    if (sanitizedFromSrc) {
      return (
        <div
          className={`${className} flex items-center justify-center ${variant === 'cover' ? 'w-full h-full' : 'w-[88%] h-[88%]'}`}
          style={{ color: fallbackColor }}
          dangerouslySetInnerHTML={{ __html: sanitizedFromSrc }}
        />
      );
    }
  }
  
  if (!src) {
    // Render fallback Lucide Preset Vector
    const IconComponent = iconMapping[fallbackIcon] || Code2;
    return (
      <div className={`flex items-center justify-center w-full h-full ${isSpin ? 'animate-spin-slow' : ''}`}>
        <IconComponent 
          className={`${className} w-[60%] h-[60%] transition-all duration-300`} 
          style={{ color: fallbackColor }} 
        />
      </div>
    );
  }

  const mediaType = detectMediaType(src);

  return (
    <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-transparent select-none">
      {mediaType === 'svg' && (
        <SvgAutoCropper svgUrl={src} className={className} alt={alt} variant={variant} />
      )}

      {mediaType === 'image' && (
        <SkeletonImage
          src={src}
          alt={alt}
          containerClassName={variant === 'cover' ? 'w-full h-full rounded-lg' : 'w-[88%] h-[88%] rounded-lg bg-transparent'}
          className={`${className} ${variant === 'cover' ? 'w-full h-full object-cover rounded-lg' : 'w-full h-full object-contain rounded-lg'}`}
          referrerPolicy="no-referrer"
        />
      )}

      {mediaType === 'video' && (
        <video 
          src={src} 
          autoPlay 
          loop 
          muted 
          playsInline 
          className={`${className} ${variant === 'cover' ? 'w-full h-full object-cover rounded-lg' : 'w-[88%] h-[88%] object-contain rounded-lg'}`}
        />
      )}

      {mediaType === 'lottie' && (
        <LottiePlayer src={src} className={className} variant={variant} />
      )}
    </div>
  );
}
