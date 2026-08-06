
class Bus extends EventTarget {

    emit(eventName, detail = {}) {
        this.dispatchEvent(new CustomEvent(eventName, { detail }));
    }

    on(eventName, callback) {
        this.when(eventName, (e) => callback(e.detail));
    }
}

export const EventBus = new Bus();
