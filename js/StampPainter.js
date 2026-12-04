// Paints strokes as flat 2D brush shapes ("stamps") laid down along the hand's path,
// each one turned the way the hand is turned. Written for this project; it replaces the
// three.js example's TubePainter.

import * as THREE from 'three';

// Brush outlines: unit 2D points (a stamp of size 1 has a radius of 1 cm).
export const SHAPES = {
	circle: Array.from( { length: 24 }, ( _, i ) => [ Math.sin( i / 24 * Math.PI * 2 ), Math.cos( i / 24 * Math.PI * 2 ) ] ),
	square: [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ],
	ribbon: [ [ 2, 0.15 ], [ 2, - 0.15 ], [ - 2, - 0.15 ], [ - 2, 0.15 ] ],
	triangle: [ [ 0, 1.2 ], [ 1.04, - 0.6 ], [ - 1.04, - 0.6 ] ],
	star: Array.from( { length: 10 }, ( _, i ) => {

		const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.5 : 1.3;
		return [ Math.sin( a ) * r, Math.cos( a ) * r ];

	} )
};

export function shapeGeometry( name, sx = 1, sy = 1 ) {

	const outline = new THREE.Shape( SHAPES[ name ].map( ( [ x, y ] ) => new THREE.Vector2( x * 0.01 * sx, y * 0.01 * sy ) ) );
	return new THREE.ShapeGeometry( outline );

}

const MAX = 30000; // stamps per shape
const _matrix = new THREE.Matrix4();
const _scale = new THREE.Vector3();

export class StampPainter {

	constructor( scene ) {

		// one instanced mesh per shape: every stamp is an instance with its own matrix and colour
		this.meshes = {};
		for ( const name of Object.keys( SHAPES ) ) {

			const mesh = new THREE.InstancedMesh( shapeGeometry( name ), new THREE.MeshBasicMaterial( { side: THREE.DoubleSide } ), MAX );
			mesh.instanceMatrix.setUsage( THREE.DynamicDrawUsage );
			mesh.setColorAt( 0, new THREE.Color() ); // create the colour buffer up front
			mesh.count = 0;
			mesh.frustumCulled = false; // its bounding sphere would not include stamps added later
			scene.add( mesh );
			this.meshes[ name ] = mesh;

		}

	}

	stamp( shape, position, quaternion, sx, sy, color ) {

		const mesh = this.meshes[ shape ];
		if ( mesh.count >= MAX ) return;
		const i = mesh.count ++;
		mesh.setMatrixAt( i, _matrix.compose( position, quaternion, _scale.set( sx, sy, 1 ) ) );
		mesh.setColorAt( i, color );
		mesh.instanceMatrix.needsUpdate = true;
		mesh.instanceColor.needsUpdate = true;

	}

	count( shape ) {

		return this.meshes[ shape ].count;

	}

	rewind( shape, count ) {

		this.meshes[ shape ].count = count;

	}

}
