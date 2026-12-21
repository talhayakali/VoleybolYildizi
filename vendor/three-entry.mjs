// Oyunun kullandığı Three.js parçaları. `vendor/build-vendor.mjs` bunu esbuild ile tek bir IIFE'ye (window.THREE) paketler.
export {WebGLRenderer,Scene,PerspectiveCamera,OrthographicCamera,Group,Object3D,Mesh,InstancedMesh,SkinnedMesh,Skeleton,Bone,Line,LineSegments,Points,Sprite,
  BufferGeometry,BufferAttribute,Float32BufferAttribute,Uint16BufferAttribute,InstancedBufferAttribute,
  BoxGeometry,SphereGeometry,CylinderGeometry,ConeGeometry,PlaneGeometry,CircleGeometry,RingGeometry,TorusGeometry,CapsuleGeometry,
  MeshLambertMaterial,MeshBasicMaterial,MeshStandardMaterial,LineBasicMaterial,LineDashedMaterial,PointsMaterial,SpriteMaterial,ShaderMaterial,
  CanvasTexture,DataTexture,Texture,HemisphereLight,DirectionalLight,AmbientLight,PointLight,
  Color,Vector2,Vector3,Vector4,Matrix4,Quaternion,Euler,Plane,Raycaster,Ray,Box3,Sphere,Fog,MathUtils,Clock,
  DoubleSide,FrontSide,BackSide,AdditiveBlending,NormalBlending,RepeatWrapping,ClampToEdgeWrapping,LinearFilter,NearestFilter,LinearMipmapLinearFilter,
  SRGBColorSpace,NoToneMapping,ACESFilmicToneMapping,REVISION} from "three";
