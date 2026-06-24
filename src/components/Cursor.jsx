import { useCustomCursor } from '../hooks/useCustomCursor';

export default function Cursor({ enabled = true }) {
    const { dotRef, ringRef } = useCustomCursor(enabled);
    return (
        <>
            <div className="cursor" ref={dotRef} />
            <div className="cursor-ring" ref={ringRef} />
        </>
    );
}
