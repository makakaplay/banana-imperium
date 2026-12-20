// Surface pigments only. No spatial data, extra shores or collision masks.
// These 8 swatches occupy one material program; location is supplied per tile.
export const littoral=Object.freeze({
  islet:    [0xf8d693,0x337356,0x638278,0xf5a33e], // green grotto
  southislet:[0xf6c783,0x658842,0xa18258,0xff7840], // old shrine
  reef:     [0xb8967a,0x446864,0x4c6066,0xe47958], // driftwood
  lagoon:   [0xffedb5,0x729f41,0x638b7b,0xffb534], // shell sand
  temple:   [0xd99c59,0x387448,0x927454,0xf7933e], // ochre earth
  volcano:  [0x584754,0x483a49,0x383447,0xef6632], // pumice
  pirates:  [0xd8ae71,0x8c903f,0x8b664f,0xd95132], // dry grass
  hearts:   [0xffc7ac,0x70a250,0xb17a73,0xff7f9b]  // coral sand
});

// Same world-space interference pattern at the shelf and the open-water floor.
// A smooth rational ridge avoids expensive large powers and high-frequency aliasing.
export const causticField=/* glsl */`
  float refractedLace(vec2 p,float t,float detail){
    vec2 k=vec2(dot(p,vec2(1.34,.87)),dot(p,vec2(-.76,1.68)));
    if(detail>.42) k+=sin(k.yx*1.41+t*vec2(.73,-.84))*.63;
    vec2 v=sin(k+t*vec2(.56,-.44));
    float fold=v.x+v.y*.84;
    float wave=v.y-v.x*.65+.36;
    return .91/(1.+112.*fold*fold)+.48/(1.+139.*wave*wave);
  }
`;
