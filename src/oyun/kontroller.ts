// Basılı tuşlardan niyet: yalnız değişince yollanır. Harita açılınca ya da pencerenin odağı gidince (tuşlar
// temizlenir) bırakılmış sayılır; gemi kendi başına uçup gitmez.

/** Shift: basılıyken itki. `acik`: oyun tuşları bizde (harita kapalı, gemi ayakta, yolda değil). */
export class Itki {
    private once = false;

    adim(basili: boolean, acik: boolean): { itki: boolean } | null {
        const simdi = basili && acik;
        if (simdi === this.once) return null;
        this.once = simdi;
        return { itki: simdi };
    }
}
