const express = require('express')
const cors = require('cors')
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const admin = require("firebase-admin");

const decoded=Buffer.from(process.env.FB_SERVICE_KEY,'base64').toString('utf-8')
const serviceAccount = JSON.parse(decoded);

const app = express()
const port = process.env.PORT || 3000;

// middleware
app.use(cors());
app.use(express.json());



const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.49nni1n.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


const verifyFireBaseToken=async (req,res,next)=>{
const authHeader=req.headers?.authorization;
// console.log(authHeader);
if(!authHeader || !authHeader.startsWith('Bearer '))
 {
   return res.status(401).send({message:"unauthorized access"})
 }
const token=authHeader.split(' ')[1];

try{
const decoded=await admin.auth().verifyIdToken(token);
console.log('decoded token', decoded)
req.decoded=decoded;
next();
}
catch(error){
  return res.status(401).send({message:"unauthorized access"})
}


}

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();

    const eventsCollection=client.db('eventDb').collection('events')
    const usersCollection=client.db('eventDb').collection('users')
    const applicationCollection=client.db('eventDb').collection('applications')


    app.get('/events',  async (req, res) => {
  const { createdBy } = req.query;

  let query = {};
  if (createdBy) {
    query = { createdBy };
  }

  
  const result = await eventsCollection.find(query).toArray();
  res.send(result);
});


app.get('/events/:id', async(req,res)=>{
  const id=req.params.id;
  const query={_id: new ObjectId(id)}
  const result=await eventsCollection.findOne(query);
        res.send(result);
})
//  events post api
app.post('/events', async (req, res) => {
  let eventsData = req.body;

  // Convert date string to Date object (only if it exists)
  if (eventsData.date) {
    eventsData.date = new Date(eventsData.date);
  }

  const result = await eventsCollection.insertOne(eventsData);
  res.send(result);
});



app.put('/events/:id', async(req,res)=>{
  const id=req.params.id;
  const filter={_id: new ObjectId(id)}
  const option={upsert:true};
  const updatedEvent=req.body;
  const updatedDoc={
    $set:updatedEvent}

  const result =await eventsCollection.updateOne(filter,updatedDoc,option);
  res.send(result);
 
})


// user related apis
app.get('/users',async(req,res)=>{
  const result=await usersCollection.find().toArray();
  res.send(result);
})

app.post('/users',async(req,res)=>{
  const userProfile=req.body;
  console.log(userProfile)
  const result =await usersCollection.insertOne(userProfile);
  res.send(result);
})

app.patch('/users',async(req,res)=>{
 const {email,lastSignInTime}=req.body;
 const filter={email: email}
 const updatedDoc={
  $set:{
    lastSignInTime:lastSignInTime
  }
 }
 const result= await usersCollection.updateOne(filter,updatedDoc)
 res.send(result)
})

app.delete('/users/:id',async(req,res)=>{
  const id= req.params.id;
  const query={_id: new ObjectId(id)}
  const result=await usersCollection.deleteOne(query);
  res.send(result);
})

// event join application apis
app.get('/applications',verifyFireBaseToken,async(req,res)=>{
  const email=req.query.email;
  // console.log('req header', req.headers)

  if(email !== req.query.email){
   return res.status(403).message({message:"forbidden access"})
  }
  const query={
    applicant:email
  }
  const result=await applicationCollection.find(query).toArray()
console.log(result)
  for (const application of result){
    const joinId=application.joinEventId;
    console.log(joinId)
   
    const JoinQuery={_id: new ObjectId(joinId)}
 
    const join=await eventsCollection.findOne(JoinQuery);
    console.log(join)
    application.title=join.title
    application.eventType=join.eventType
    application.thumbnailUrl=join.thumbnailUrl
  }
  res.send(result);
})

app.post('/applications',async(req,res)=>{
  const application=req.body;
  console.log(application);
  const result=await applicationCollection.insertOne(application);
  res.send(result);
})


    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`assignment 11 is running on port ${port}`)
})
