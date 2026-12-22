import { auth } from "../firebase/firebaseApp";

export class BackendError extends Error {
    constructor(public readonly status:number, message: string){
        super(message);
    }
}


export class BackendClient {
    constructor(
        private readonly baseUrl:string,
        //returns a fresh Firebase token each time
        private readonly getIdToken: () => Promise<string>
    ) {}

    //sends a req with the user's token attached
    //throws on any non-2xx status
    async request(path:string, init:RequestInit = {}): Promise<Response> {
        const token = await this.getIdToken();
        const res = await fetch(`${this.baseUrl}${path}`,{
            ...init,
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new BackendError(res.status, `Backend returned ${res.status}`);
        return res;
    }

    //for showing/downloading a file: the ui needs
    //the url plus the auth header
    async fileSource(path:string): Promise<{ uri:string; headers: Record<string, string> }> {
        const token = await this.getIdToken();
        return { uri: `${this.baseUrl}${path}`, headers: { Authorization: `Bearer ${token}` } };
    }
}


//the client that entire app uses
export const backendClient = new BackendClient(
    process.env.EXPO_PUBLIC_BACKEND_URL!,
    async () => {
        await auth.authStateReady();
        const user = auth.currentUser;
        if(!user) throw new Error("you must sign in to the app first!!!");
        return user.getIdToken();   //refreshes automatically if expired
    }
)