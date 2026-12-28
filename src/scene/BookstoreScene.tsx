import React, { Component, ReactNode, Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { BookstoreBuilding } from './BookstoreBuilding';
import { BookstoreInterior } from './BookstoreInterior';
import { CameraRig } from './CameraRig';
import { EnvironmentWorld } from './EnvironmentWorld';

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#090f1d] text-amber-100 p-6">
          <div className="glass-panel rounded-2xl p-6 max-w-md text-center space-y-2">
            <h2 className="font-serif text-lg font-semibold text-amber-300">
              3D 渲染初始化提示
            </h2>
            <p className="text-xs text-slate-300">{this.state.message}</p>
            <p className="text-[11px] text-slate-400">
              请确认浏览器已开启 WebGL 硬件加速，右侧档案库与播放功能仍可正常使用。
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const BookstoreScene: React.FC = () => {
  return (
    <SceneErrorBoundary>
      <div className="w-full h-full relative">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [14.8, 7.6, 15.6], fov: 40, near: 0.1, far: 210 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
        >
          <Suspense fallback={null}>
            <EnvironmentWorld />
            <BookstoreBuilding />
            <BookstoreInterior />
            <CameraRig />
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                luminanceThreshold={1.05}
                luminanceSmoothing={0.25}
                intensity={0.48}
              />
            </EffectComposer>
          </Suspense>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};
